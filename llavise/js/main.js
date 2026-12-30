// Start-up and the main loop.
//   ?q=high|med|low   quality        ?ch=ch03&beat=raid   start there        ?unlock   every chapter open
//   ?bot              a test player plays the whole game; ?bot=ch03 plays one chapter; ?speed=8 steps per frame
import * as THREE from 'three';
import { setQuality, params, opts, ev, store, Q, isTouch, clamp } from './core.js';
import { UI } from './ui.js';
import { juntos } from './juntos.js';
import './medias.js';
import { Soltura } from './soltura.js';
import { Ritmo } from './ritmo.js';
import { Calor } from './calor.js';
import { huesos } from './huesos.js';
// the heads that the app for Android carries dense too (DENSE in android-llavise/build.py is the same list), for phones with memory to spare
const FINE = 'h_madeja h_maese h_inq h_remedios h_paqui h_nino h_seno h_encarna h_candao h_grey h_irving h_donjuan h_murillo h_valdesleal h_aguador h_manara h_tejedora h_tejedor1 h_tejedor2 h_tieso h_vieja h_amolao h_chiflo h_ortiz h_of1 h_of2 h_of3 h_beanie h_wood'.split(' ');

const step = () => isTouch && Q.level === 'low' ? 1 / 30 : 1 / 60;   // how finely the bodies are moved. A phone on the lowest level does it once for each of its thirty pictures (the test player has always gone at this step)
const eng = window.__llavise = { bot: params.has('bot'), fast: params.has('bot') || params.has('fast'), unlockAll: params.has('unlock') || !!window.__muestra || !!window.__fono };

async function start(saved) {
  if (saved && typeof saved === 'object') store.load(saved);
  Object.assign(opts, store.get('opts', {}));
  let audio = null;
  eng.onGesture = () => { if (audio && !audio.ready) { try { audio.init(); audio.setVolumes?.(opts); } catch (e) { console.warn('audio', e); } } };
  // the music begins with the wall and not when everything is loaded. Both apps let a page sound by itself; a browser waits for the first touch (ui._gesture)
  if (!eng.fast && !params.has('ch')) import('./audio.js').then(async m => { audio = eng.audio = m.audio; audio.setVolumes?.(opts); audio.music('menu', { fade: 0.25 }); if (await audio.allowed()) eng.onGesture(); }).catch(e => console.warn('no early music', e));
  setQuality(params.get('q') || opts.quality);
  if (isTouch) document.body.classList.add('touch');
  // what will be wanted is asked for now, all at once, and not one file after another as each is reached
  if (!window.__muestra) for (const f of 'player gfx phys nav fx mats astc astc_lista objetos fino kit monu monu2 props pegatinas people densa pelos audio marks actors story game chars world solido encuadre tiendas districts/lib districts/real districts/santacruz districts/santacruz_morning'.split(' ')) { const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = new URL(`./${f}.js`, import.meta.url).href; document.head.append(l); }
  const canvas = document.getElementById('c');
  const { Input, Player, CameraRig } = await import('./player.js');
  eng.input = new Input(canvas);
  const ui = eng.ui = new UI(eng); eng.steps = []; { const say = ui.boot.bind(ui); ui.boot = (p, t) => { eng.steps.push([Math.round(performance.now()), t]); say(p, t); }; } ui.boot(0.02, 'Encendiendo los faroles');   // eng.steps: when each step of the start began, to see where the time goes
  const tick = () => new Promise(r => setTimeout(r, 16));
  try {
    const [{ Gfx }, { Phys, loadJolt }, { Nav, loadRecast }, { Fx }] = await Promise.all([import('./gfx.js'), import('./phys.js'), import('./nav.js'), import('./fx.js')]);
    const gfx = eng.gfx = new Gfx(canvas); gfx.steps = eng.steps; gfx.setMood('night'); ui.boot(0.1, 'Mezclando la cal y el albero'); await tick();
    const jolt = loadJolt(), paths = loadRecast(); jolt.catch(() => 0); paths.catch(() => 0);   // they are made ready beside us while the walls are painted
    const { makeMaterials } = await import('./mats.js'); eng.M = makeMaterials({ quality: Q.tex, fine: Q.detail > 2, anisotropy: Math.min(Q.tex === 'low' ? 4 : Q.tex === 'med' ? 8 : 16, gfx.renderer.capabilities.getMaxAnisotropy()) }); await eng.M.ready; gfx.ask(Object.values(eng.M)); ui.boot(0.34, 'Despertando a la física (Jolt)'); await tick();
    await jolt; eng.phys = new Phys(); ui.boot(0.44, 'Trazando los caminos (Recast)'); await tick();
    await paths; eng.nav = new Nav(); ui.boot(0.5, 'Labrando puertas y arcos'); await tick();
    const [{ makeKit }, { makeMonu }, { makeProps }] = await Promise.all([import('./kit.js'), import('./monu.js'), import('./props.js')]);
    eng.K = makeKit(eng.M); eng.U = makeMonu(eng.M); eng.P = makeProps(eng.M); try { eng.U2 = (await import('./monu2.js')).makeMonu2(eng.M); } catch (e) { console.warn('monu2 not there yet'); } ui.boot(0.62, 'Sacando chispas (Effekseer)'); await tick();
    eng.fx = new Fx(gfx); if (!isTouch) await eng.fx.init(p => ui.boot(0.62 + 0.1 * p, 'Sacando chispas (Effekseer)'));
    else { const wait = setInterval(() => { if (gfx.hold) return; clearInterval(wait); setTimeout(() => eng.fx.init(), 900); }, 300); }   // a phone makes its 24 shaders once there is something to look at: until then the sparks are our own
    // the people: lifelike rigged figures where there is one for the kind, the code-built figure otherwise
    ui.boot(0.72, 'Llamando a la gente'); await tick();
    try { const PP = await import('./people.js'), size = Q.tex === 'low' ? { maxTex: 512 } : Q.tex === 'med' ? { maxTex: 1024, dense: isTouch ? ['h_espe', 'b_jacket', ...(window.__fono && (navigator.deviceMemory ?? 4) > 4 ? FINE : [])] : true } : {};   // a good phone draws Espe herself as a computer does: she is always the nearest
      // on a phone each chapter brings its own cast and forgets the one before (js/reparto.js); a computer has room for everybody at once
      if (isTouch || params.has('reparto')) { const { REPARTO } = await import('./reparto.js'); let turn = 0; eng.cast = async (id, step) => { const only = REPARTO[id]; await PP.loadPeople(step, { ...size, only: only ? ['espe', 'folk', ...only] : undefined, folk: only ? 5 : 0, turn: turn++, drop: true }); }; }
      await PP.loadPeople(p => ui.boot(0.72 + 0.02 * p, 'Llamando a la gente'), eng.cast ? { ...size, only: ['espe', 'folk'], folk: 3 } : size); eng.people = PP; } catch (e) { console.warn('people: not loaded, using the built figures', e); }
    try { eng.fieras = (await import('./criaturas.js')).criaturas({ small: Q.tex === 'low' || Q.tex === 'med' && isTouch }); } catch (e) { console.warn('creatures: not loaded', e); }   // the Lizard, the Giantess, the King's head: made bodies for the figures of js/chars.js, brought by the chapters that need them
    ui.boot(0.74, 'Afinando el órgano'); await tick();
    try { audio = eng.audio = (await import('./audio.js')).audio; } catch (e) { console.warn('no audio', e); }
    if (audio) { // names the scripts use for sounds the composer filed under another name
      const AKA = { alert_q: 'lost', orange_hit: 'splat', pickup: 'pick_orange', duende: 'coin', tile: 'tile_get', key: 'key_jingle', candil_on: 'spark', candil_off: 'ui_back', door_open: 'door_creak', door_close: 'door_slam', gate_creak: 'door_creak', lock_slip: 'pin_fail', lock_set: 'pin_set', page: 'ui_move', phone: 'bell_small', flute: 'chiflo' };
      const sfx0 = audio.sfx.bind(audio); audio.sfx = (n, o) => sfx0(audio.sounds?.includes(n) ? n : (AKA[n] ?? n), o); }
    const [{ Actors }, { StoryBook }, { Game }, { makeCharacter }] = await Promise.all([import('./actors.js'), import('./story.js'), import('./game.js'), import('./chars.js')]);
    eng.actors = new Actors(eng); eng.story = new StoryBook(eng);
    // a named actor is dressed by its id where the people module knows it (remedios, paqui, ortiz...), whatever kind the script asked for
    eng.makeChar = (kind, o = {}) => { let c = null; try { const k = (o.id && eng.people?.lookFor?.(o.id)) || kind; c = eng.people?.makePerson(k, o) ?? null; } catch (e) { console.warn('people:', kind, e.message); } c = c ?? makeCharacter(kind, o); gfx.fillFigure?.(c.root); return params.get('huesos') === '0' ? c : huesos(c); };
    eng.player = new Player(eng, eng.makeChar('espe', {})); eng.player.kind = 'espe'; eng.player.height = eng.player.char?.height ?? 1.68;
    eng.cam = new CameraRig(eng); eng.game = new Game(eng);
    (await import('./tiendas.js')).install(eng);   // shops and taverns
    eng.snapshot = () => { try { window.claude?.hot?.snapshot?.(() => store.all()); } catch (e) { /* not in an artifact */ } };
    if (juntos()) gfx.early();   // Espe's own shaders, while the first place is being built
    ui.boot(0.86, 'Abriendo la ciudad'); await tick();
  } catch (e) { console.error(e); ui.boot(1, 'No ha arrancao: ' + (e?.message ?? e)); window.__error = String(e?.stack ?? e); window.__done = true; return; }

  const game = eng.game, gfx = eng.gfx, player = eng.player, cam = eng.cam, input = eng.input;
  let playing = false, acc = 0, fpsT = 0, fpsN = 0, slow = 0, still = 0;
  const heat = eng.heat = new Calor(), pace = eng.pace = new Ritmo(), ease = eng.ease = isTouch && !eng.fast ? new Soltura() : null, limit = () => { const n = heat.limit(opts.fps ?? 60); if (ease) ease.want = n || 60; pace.setLimit(ease ? ease.limit : n); }, wake = () => { still = 0; }; limit(); if (params.has('fps')) pace.setLimit(+params.get('fps'));   // still: how long the picture behind a pause has been the same
  addEventListener('resize', () => { gfx.resize(); wake(); }); document.addEventListener('visibilitychange', wake); ev.on('pause', wake);
  ev.on('quality', () => { store.set('lento', 0); setQuality(opts.quality); gfx.resize(); wake(); ease?.reset(); });
  ev.on('opts', () => { audio?.setVolumes?.(opts); gfx.applyBright?.(); limit(); wake(); }); ev.on('pause', on => audio?.pause?.(on));
  ev.on('title', () => { playing = false; title(); });
  ev.on('finished', async () => { playing = false; if (eng.bot) return; if (window.__muestra) await ui._confirm('Hasta aquí llega la prueba', 'Lo que viene después está en el juego entero, en el ordenador.', 'Elegir otro capítulo', null); title(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { audio?.pause?.(true); } else if (!ui.paused) audio?.pause?.(false); });

  async function title() {
    input.unlock(); input.wantLock = false;
    if (!eng.world?.done || game.chapter) { try { game.token++; game.chapter = null; const d = (await (await import('./chapters/index.js')).DISTRICTS.santacruz()).default; await game.build(d, { variant: 'title' }); const p = eng.world.points.title ?? eng.world.points.start ?? new THREE.Vector3(); player.teleport(p, p.yaw ?? 0); const a = eng.world.points.titleCam ?? p.clone().add(new THREE.Vector3(0, 2.2, 7)), b = eng.world.points.titleLook ?? p.clone().add(new THREE.Vector3(0, 2.4, -6)); cam.shot(a.clone().setY(a.y + (eng.world.points.titleCam ? 0 : 0)), b, { fov: 40, move: new THREE.Vector3(0.05, 0.012, 0) }); player.char.root.visible = !!eng.world.points.title; } catch (e) { console.error('title scene', e); } }
    await gfx.warm(); audio?.music('menu'); gfx.fadeIn(1.5); ui.bootDone();
    let r; do r = await ui.menu({ canContinue: game.hasSave, chapters: game.chapterList(), version: window.LlaviseFono?.version() || '1.0' });
    while (r.action === 'chapter' && game.state.beat && !(await ui._confirm('¿Empezar este capítulo?', 'La partida sigue desde ahí y se pierde el punto por donde ibas. Las llaves, los azulejos y el duende no se pierden.')));   // it is the one save there is
    eng.onGesture(); player.char.root.visible = true; if (!isTouch) { input.wantLock = true; input.lock(); }
    if (r.action === 'new') game.newGame();
    playing = true; game.play(r.action === 'chapter' ? r.chapter : (r.action === 'new' ? null : game.state.chapter), r.action === 'continue' ? game.state.beat : null);
  }

  function sim(h) { player.step(h, input, cam.yaw); eng.phys.step(h); eng.actors.mark(); eng.nav.update(h); game.step(h); }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!pace.due(now, eng.fast)) return;   // not every beat of a fast screen (js/ritmo.js)
    const dt = Math.min(0.1, pace.dt); const w0 = performance.now(); if (heat.tick(dt)) { limit(); if (ease) ease.cap = heat.cap; else if (opts.quality === 'auto' && gfx.scale > heat.cap) { gfx.scale = heat.cap; gfx.resize(); } }   // a phone about to get too hot (js/calor.js)
    input.frame(); ui.update(dt);
    // Behind the title and the list of chapters there is nothing to see, and behind a pause nothing moves: the picture that is there stays.
    const covered = ui.covered || !innerWidth || !innerHeight; still = ui.paused && !eng.fast && gfx.fade === gfx.fadeTo ? still + dt : 0; if (!eng.fast && (covered || still > 0.7)) { audio?.update?.(dt); input.endFrame(); fpsT = fpsN = 0; return; }
    const run = eng.world?.done && !ui.paused; let simDt = 0;
    if (run) {
      if (eng.fast) { const n = +(params.get('speed') || 8); for (let i = 0; i < n; i++) sim(1 / 30); simDt = n / 30; }
      else { const STEP = step(); acc += dt; let n = 0; while (acc >= STEP - 1e-6 && n < 4) { sim(STEP); acc -= STEP; n++; } if (acc > STEP) acc = 0; simDt = dt; }
      const k = eng.fast ? 1 : clamp(acc / step()); player.update(dt, k); eng.actors.update(simDt, k); eng.world.update(simDt, player.pos); if (playing) game.update(dt); eng.fx.update(dt);
      audio?.listener?.(gfx.camera.position, cam.right ?? new THREE.Vector3(1, 0, 0)); audio?.update?.(dt);
    }
    eng.story?.plano?.tick(dt); cam.update(dt, player, run && playing && !ui.modal ? input : null);
    gfx.update(dt, player.vis); if (!covered) { eng.actors.turns.before(eng.actors.list); gfx.render(dt); eng.actors.turns.after(); } input.endFrame();
    // a phone is looked after once a second, at whatever level it plays (js/soltura.js)
    if (ease) { const js = performance.now() - w0; eng.js = (eng.js ?? js) * 0.95 + js * 0.05; if (!run || !playing || ui.modal || covered || performance.now() - (gfx.since ?? 0) < 4000) ease.reset(0.6); else if (ease.tick(pace.dt, js, pace.rate)) { limit(); if (gfx.scale !== ease.scale) { gfx.scale = ease.scale; gfx.resize(); }
      if (ease.stuck >= 4 && Q.level !== 'low' && opts.quality === 'auto') { ease.stuck = 0; setQuality('low'); gfx.lighter(); store.set('lento', 1); gfx.resize(); ease.reset(3); } } }
    if (opts.speed && !eng.bot) dial(dt, performance.now() - w0); else if (dialEl) { dialEl.remove(); dialEl = null; }
    // on a slow machine, quietly step the quality down once
    fpsT += dt; fpsN++; if (fpsT > 4) { const real = fpsN / fpsT, fps = real * Math.max(1, 60 / pace.rate); fpsT = fpsN = 0;   // against what was asked for: 30 of 30 is as good as 60 of 60
      if (!ease && playing && !eng.fast && opts.quality === 'auto' && performance.now() - (gfx.since ?? 0) > 7000) {
      // first draw fewer pixels, then drop a level; and give the pixels back when there is time to spare
      if (fps < (gfx.up ? 36 : 27) && gfx.scale > (gfx.up ? 0.6 : 0.7)) { gfx.scale = Math.max(gfx.up ? 0.6 : 0.7, gfx.scale - (fps < 24 ? 0.2 : 0.1)); gfx.resize(); }
      else if (fps < 24 && Q.level !== 'low' && ++slow >= 2) { slow = 0; setQuality({ ultra: 'high', high: 'med' }[Q.level] ?? 'low'); if (isTouch) { gfx.lighter(); store.set('lento', 1); } gfx.resize(); }   // a phone remembers it: the next time it starts light
      else if (fps > 55 && gfx.scale < heat.cap) { gfx.scale = Math.min(heat.cap, gfx.scale + 0.05); gfx.resize(); } } eng.fps = real; }
  }
  requestAnimationFrame(frame);

  // The numbers of Ajustes, "Ver la velocidad": pictures a second, the longest wait of the last second, milliseconds of the game's own work, the size it is drawn at, and what draws it. One look at them says where a phone is short.
  let dialEl = null, dT = 0, dN = 0, dW = 0, dJ = 0;
  function dial(dt, js) {
    if (!dialEl) { dialEl = document.createElement('div'); dialEl.style.cssText = 'position:fixed;left:50%;top:2px;transform:translateX(-50%);z-index:99;font:600 11px/1.3 ui-monospace,monospace;color:#fff;background:#000a;padding:2px 8px;border-radius:6px;pointer-events:none;white-space:pre;text-align:center'; document.body.append(dialEl); dT = dN = dW = dJ = 0; }
    const real = pace.dt; dT += real; dN++; dJ += js; dW = Math.max(dW, real); if (dT < 1) return;
    const i = gfx.renderer.info.render, b = gfx.composer?.inputBuffer ?? gfx.renderer.domElement; dialEl.textContent = `${(dN / dT).toFixed(0)} img/s · peor ${(dW * 1000).toFixed(0)} ms · juego ${(dJ / dN).toFixed(1)} ms · ${b.width}×${b.height} · ${Q.level}${ease?.half ? ' · 30' : ''}\n${i.calls} piezas · ${(i.triangles / 1000).toFixed(0)} mil tri · ${String(Q.gpu ?? '').replace(/^ANGLE \(|\)$/g, '').slice(0, 60)}`; dT = dN = dW = dJ = 0;
  }

  window.__ready = true;
  if (eng.bot) {                        // the test player
    const only = params.get('bot'); eng.actors.safe = true; ui.bootDone(); playing = true; player.char.root.visible = true;
    ev.on('chapterDone', id => { if (only && only !== '1') { eng.botOnly = true; window.__report = { log: game.botLog, warps: game.botWarps, time: Math.round(game.time), chapter: id }; window.__done = true; } });
    ev.on('finished', () => { window.__report = { log: game.botLog, warps: game.botWarps, time: Math.round(game.time), all: true }; window.__done = true; });
    ev.on('broken', () => { window.__report = { log: game.botLog, warps: game.botWarps, broken: true }; window.__done = true; });
    game.newGame(); eng.unlockAll = true; game.play(only && only !== '1' ? only : (params.get('ch') || null), params.get('beat'));
  } else if (params.has('ch')) { ui.bootDone(); eng.unlockAll = true; playing = true; if (!isTouch) input.wantLock = true; game.play(params.get('ch'), params.get('beat')); }
  else title();
}

try { if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? null); } catch (e) { start(null); }
