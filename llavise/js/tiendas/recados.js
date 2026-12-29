// Small errands of those who are already behind a counter: a till with the key broken in it, three empty bottles, a supper that nobody must see. None sends her anywhere she was not going.
const F = S => S.eng.game.state.flags;
/** Before the first order of a visit: talk only when there is something new to say. */
const una = (S, k, v) => { const L = S.st.dicho ??= {}; if (L[k] === v) return false; L[k] = v; return true; };

/** Trini, of the calentitos: her cash tin has the key broken inside. */
export async function caja(g, T, S) {
  const f = F(S); if (S.eng.fast || f.trini === 3) return; await S.habla(g, 'lata'); if (f.trini !== 2) return S.eng.game.save();
  const pl = S.eng.player; pl.setPose?.('hold'); let ok = false; try { ok = await g.lockpick({ pins: 3, kind: 'hierro', title: 'La lata de Trini', id: 'tiendas/lata' }); } finally { pl.setPose?.(null); }
  if (!ok) { f.trini = 1; S.dice(T, 'No corre prisa. Llevo desde el martes, un ratito más ni lo noto.'); return S.eng.game.save(); }
  f.trini = 3; S.eng.audio?.sfx('lock_open'); await S.habla(g, 'lata_abierta'); S.gana(3, 'Lo de Trini'); S.eng.game.save();
}

/** Salud, of the water stand: a perra for each empty, and one more for stooping. */
export async function cascos(g, T, S) {
  const f = F(S), n = S.st.cascos ?? 0; if (S.eng.fast || f.cascos === 2 || !una(S, 'cascos', `${f.cascos ?? 0}:${n}`)) return; f.llevas = n; await S.habla(g, 'botellas'); una(S, 'cascos', `${f.cascos ?? 0}:${n}`);
  if (f.cascos === 2) S.gana(4, 'Los cascos de Salud'); S.eng.game.save();
}
export const CASCO = (at, caida = 0) => ({ kind: 'casco', at, caida, coge: S => { const n = S.st.cascos = (S.st.cascos ?? 0) + 1; S.eng.audio?.sfx('pickup', { pitch: 1.3 }); S.eng.ui.toast(n < 3 ? `Un casco vacío (${n} de 3)` : 'Tres cascos vacíos. A Salud le faltaban tres', { sec: 3 }); } });

/** Melchor, of the fried fish, and Dulcenombre, of the cakes, across the square. */
export async function papelon(g, T, S) { const f = F(S); if (S.eng.fast || !una(S, 'papelon', f.papelon ?? 0)) return; await S.habla(g, 'pescao'); una(S, 'papelon', f.papelon ?? 0); S.eng.game.save(); }
export async function cena(g, T, S) { const f = F(S); if (S.eng.fast || f.papelon !== 1) return; await S.habla(g, 'pescao_llega'); if (f.papelon === 2) S.gana(3, 'La cena de Dulcenombre'); S.eng.game.save(); }
