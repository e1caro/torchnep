// Chapter 1 — La calor. Above, at night. A call-out to a door that is not there.
// This file is also the pattern the other chapters follow: see ENGINE.md.
export default {
  title: 'La calor', sub: 'Barrio de Santa Cruz · las cuatro menos veinte de la madrugá', district: 'santacruz', variant: 'night', music: 'arriba_noche', start: 'start',
  caught: { amolao: 'Don Amolao se toca el ala del sombrero. «Vista. Apuntá. Y muchas gracias.»', chiflo: 'Lo último que oyes es un chiflo de afilador, mu contento.' },

  // people who are in the district for the whole chapter
  setup(g) {
    g.spawn('remedios', 'mendigo', 'remedios', { seed: 3, pose: 'sit', name: 'La Remedios' });
    g.spawn('tieso', 'tieso', 'tieso', { pose: 'sit' });
    g.loop('grillos', true);   // twenty to four at night: crickets, the cicadas sleep
    g.loop('fountain', true, 'plazaB');
    g.thing('moto', 'moto', 'La moto', () => g.say('moto'), { r: 1.8 });
    g.thing('tieso', '@tieso', 'Hablar', () => g.say('tieso_asleep'), { once: true });
  },

  beats: [
    { id: 'call', at: 'start',
      async run(g) {
        await g.cine(async () => {
          g.shot([-70.7, 1.5, 15.5], '@player', { fov: 36, move: [0.05, 0, 0] });
          await g.wait(1.6); await g.say('call');
        });
        g.toast(g.ui.hintMove ?? 'Muévete con WASD y mira con el ratón.', { sec: 6 });
        g.objective('Busca la puerta del Callejón del Agua', 'plazaB');
        await g.reach('a1mid', { r: 4, marker: false });
        g.toast((g.ui.touch ? 'Toca las flechas pa correr.' : 'Mantén Mayús pa correr.') + ' Los azulejos son tu aliento: andando se recomponen.', { sec: 6 });
        await g.reach('plazaB', { r: 6, marker: false });
      } },

    { id: 'neighbour', at: 'plazaB',
      setup(g) { g.spawn('encarna', 'folk', 'neighbour', { seed: 41, above: true, name: 'Encarna' }); },
      async run(g) {
        const e = g.actor('encarna'); e.face(g.player.pos); g.bark('encarna', '¡Espe! ¡Aquí!');
        g.objective('Ayuda a Encarna con su puerta', '@encarna');
        await g.reach('@encarna', { r: 2.6 });
        await g.say('neighbour');
        g.player.setPose('kneel');
        let ok = false; while (!ok) { ok = await g.lockpick({ pins: 2, kind: 'hierro', title: 'La puerta de Encarna', id: 'ch01/encarna' }); if (!ok) { g.player.setPose(null); await g.use('otravez', { at: '@encarna', label: 'Probar otra vez', r: 2.8 }); g.player.setPose('kneel'); } }   // leaving the lock gives the game back (pause, menu) until she tries again
        g.player.setPose(null); g.sfx('door_open', '@encarna'); g.give('duende', 2, { name: 'Encarna te debe una (+2 de duende)' });
        await g.say('neighbour_done');
        e.walkTo(g.pt('neighbour').clone().add({ x: -1.6, y: 0, z: 0 })).then(() => e.hide());
      } },

    { id: 'remedios', at: 'plazaB',
      setup(g) { g.despawn('encarna'); },
      async run(g) {
        g.bark('remedios', '¡Chss! ¡Miarma! ¡Ven pacá!');   // she sits off the straight way to the wall: the arrow has to go to her, or nobody meets her
        g.objective('A ver qué quiere la mujer que pide en la plaza', '@remedios');
        await g.reach('@remedios', { r: 3.2 });
        await g.say('remedios'); g.music('st_knock');
        g.codex('porteros');
      } },

    { id: 'wall', at: 'a2mid',
      setup(g) { g.spawn('madeja', 'madeja', 'madeja', { pose: 'down' }); },
      async run(g) {
        g.objective('Busca la puerta del Callejón del Agua', 'wall');
        await g.reach('plazaC', { r: 5.5, marker: false });
        g.music('silence', { sec: 0 });
        await g.cine(async () => {
          g.shot([-42.2, 1.5, -49.6], 'postigo', { fov: 34 });
          await g.say('wall');
        });
        // the grinders come down the alley; the lock has to be open before they turn the corner
        g.spawn('amolao', 'amolao', 'grinders', { move: true }).walkTo(g.pt('grindersC'), { speed: 1.15, wait: false });
        g.spawn('chiflo', 'chiflo', g.pt('grinders').clone().add({ x: 1.2, y: 0, z: -0.6 }), { move: true }).walkTo(g.pt('grindersC').clone().add({ x: 0.5, y: 0, z: -0.9 }), { speed: 1.15, wait: false });
        g.music('sigilo'); g.loop('grind', true, '@amolao');
        g.objective('Abre la puerta antes de que te vean', 'postigo');
        for (;;) {
          await g.reach('wall', { r: 2.2, marker: false });
          g.player.faceTo = Math.PI; g.player.setPose('kneel');
          const ok = await g.lockpick({ pins: 3, kind: 'hierro', title: 'Una puerta que no está', time: 45, id: 'ch01/postigo' });
          g.player.setPose(null); g.player.faceTo = null;
          if (ok) break;
          if (g.actor('amolao').pos.distanceTo(g.player.pos) < 9) await g.fail('El chiflo se calla, justo detrás tuya.');
        }
        g.door('postigo').open(); g.sfx('lock_open'); g.music('st_key'); g.loop('grind', false);
      } },

    { id: 'hide', at: 'inside',
      setup(g) {
        g.door('postigo').open(); g.spawn('madeja', 'madeja', 'inside', { pose: null, follow: { dist: 1.4, speed: 2.2 } });
        if (g.resuming) { g.spawn('amolao', 'amolao', 'grindersC'); g.spawn('chiflo', 'chiflo', g.pt('grindersC').clone().add({ x: 0.5, y: 0, z: -0.9 })); }
      },
      async run(g) {
        const m = g.actor('madeja'); m.follow(g.player, { dist: 1.4, speed: 2.4 });
        g.objective('Entra, corre', 'inside'); await g.reach('inside', { r: 2.5 });
        await g.say('inside');
        g.music('sigilo'); g.objective('Sal de la luz', 'hide');
        // now they hunt: seen is caught
        const way = L => L.map(n => g.pt(n)), RA = way(['inside', 'pool', 'gate', 'hide2', 'pool', 'inside']), RC = way(['inside', 'hide2', 'gate', 'pool', 'inside']);
        g.despawn('amolao', 'chiflo');   // they were in the street behind, and wait there until she is in the dark, so that she sees them come in; if she dawdles, they come all the same
        const a = g.enemy('amolao', 'amolao', [-45, 0, -51.6], { sight: 13, run: 4.6, wait: 2.5, speed: 1.3 });
        const c = g.enemy('chiflo', 'chiflo', [-44.6, 0, -47.6], { sight: 10, run: 4.9, wait: 2, speed: 1.4 });
        let inside = false; const t1 = g.time, dark = () => g.world.inZone('dark', g.player.pos) && g.player.light < 0.3, enter = () => { if (inside) return; inside = true; for (const [e, R] of [[a, RA], [c, RC]]) { e.route = R; e.ri = 0; e.fsm.changeTo('patrol'); } };
        await g.until(() => { if (g.time - t1 > 9) enter(); return dark(); }, { label: 'in the dark', bot: () => { g.eng.game.hint = { type: 'reach', pos: g.pt('hide') }; } });
        g.eng.game.hint = null;
        if (!inside) {
          for (const e of [a, c]) { e.setPassive(true); e.walkSpeed = 2.3; } enter();
          await g.cine(async () => { g.shot([-48.6, 1.15, -64.2], [-45, 1.5, -55], { fov: 40, move: [0.12, 0.05, 0] }); await g.wait(3.6); });
          g.eng.cam.snap(Math.atan2(-45 - g.player.pos.x, -60 - g.player.pos.z)); a.walkSpeed = 1.3; c.walkSpeed = 1.4; for (const e of [a, c]) e.setPassive(false);
        }
        g.objective('Quédate a oscuras hasta que se vayan', null);
        g.say('pass', { free: true, cam: 'keep' });
        await g.wait(27);
        // They give up, and are seen to go: out by the door they came in at, and only then is it over. Whoever steps into the light meanwhile is still caught
        for (const [e, x] of [[a, -45.2], [c, -44.8]]) { e.route = []; e.home = g.pt([x, 0, -46]); e.homeYaw = 0; e.o.sweep = 0; e.walkSpeed = 2.1; }
        const out = e => e.pos.z > -53.4 && e.state === 'patrol', t0 = g.time; await g.until(() => out(a) && out(c) || g.time - t0 > 24 && g.actors.alarm() < 0.3, { label: 'they go' });
        g.despawn('amolao', 'chiflo'); g.ui.lineOff?.(); g.music('arriba_noche');
      } },

    { id: 'gate', at: 'hide',
      setup(g) { g.despawn('amolao', 'chiflo'); g.spawn('madeja', 'madeja', 'hide', { follow: { dist: 1.4, speed: 2.4 } }); g.door('postigo').open(); },
      async run(g) {
        const m = g.actor('madeja');
        await g.say('after');
        g.objective('Vuelve con Madeja a la puerta del muro', 'inside');
        await g.reach('inside', { r: 3 });
        await g.cine(async () => {
          m.stop(); await m.walkTo(g.pt('inside')); m.face(Math.PI * 0); g.shot([-41.7, 1.65, -58.5], '@madeja', { fov: 36 });
          await g.wait(0.6); await g.say('shut'); g.music('st_shut'); g.codex('llavise');
        });
        m.follow(g.player, { dist: 1.6, speed: 2.4 });
        g.music('hilo'); g.objective('Sigue a Madeja hasta la puerta grande', 'gate');
        await g.reach('gate', { r: 3.5 });
        await g.cine(async () => {
          m.stop(); m.walkTo(g.pt('gateLock'), { wait: false });
          g.shot([-38.5, 2.4, -78.2], 'gateLock', { fov: 44, move: [-0.1, 0.02, 0] });
          await g.wait(1.2); await g.say('gate'); g.flag('keys', 1); g.codex('puertas');
          await g.fadeOut(2.2); await g.wait(0.8); g.music('st_end'); await g.say('sleep', { cam: 'keep' });
        });
      } },
  ],
};
