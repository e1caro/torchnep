// The picture of a lock being picked, as an object: lit, shaded and moved in three dimensions. js/lock.js keeps the rules and calls paint() every frame;
// each family has its own view in js/lock3d/. A family without one, or a browser without WebGL, falls back to the drawing in js/lock.js.
import { PinesView } from './lock3d/pines.js';
import { GuardasView } from './lock3d/guardas.js';
import { CandaoView } from './lock3d/candao.js';
import { PalancasView } from './lock3d/palancas.js';

export const VIEWS = { pines: PinesView, guardas: GuardasView, candao: CandaoView, palancas: PalancasView };
/** sim: the running lock. o: { gfx (the game's renderer, or nothing in tests), kind, held() -> true while the game behind is stopped }. */
export function makeView(sim, o = {}) { const F = VIEWS[sim.family]; if (!F) return null; try { return new F(sim, o); } catch (e) { console.warn('lock3d: ' + sim.family + ' stays on the drawing', e); return null; } }
