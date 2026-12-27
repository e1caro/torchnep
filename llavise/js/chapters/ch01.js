// Chapter 1 — La calor. Above, at night. A call-out to a door that is not there.
// This file is also the pattern the other chapters follow: see ENGINE.md.
export default {
  title: 'La calor', sub: 'Barrio de Santa Cruz · 3:40 in the morning', district: 'santacruz', variant: 'night', music: 'arriba_noche', start: 'start',
  caught: { amolao: 'Don Amolao tips his hat. "A pleasure doing business."', chiflo: 'The last thing you hear is a pan flute.' },

  // people who are in the district for the whole chapter
  setup(g) {
    g.spawn('remedios', 'mendigo', 'remedios', { seed: 3, pose: 'sit', name: 'La Remedios' });
    g.spawn('tieso', 'tieso', 'tieso', { pose: 'sit' });
    g.loop('cicadas', true); g.loop('fountain', true, 'plazaB');
    g.thing('moto', 'moto', 'The moto', () => g.say('moto'), { r: 1.8 });
    g.thing('tieso', '@tieso', 'Talk', () => g.say('tieso_asleep'), { once: true });
  },

  beats: [
    { id: 'call', at: 'start',
      async run(g) {
        await g.cine(async () => {
          g.shot([-0.6, 1.5, 1.2], '@player', { fov: 36, move: [0.05, 0, 0] });
          await g.wait(1.6); await g.say('call');
        });
        g.toast(g.ui.hintMove ?? 'Move with WASD or the left stick. Look with the mouse.', { sec: 6 });
        g.objective('Find the door in the Callejón del Agua', 'plazaB');
        await g.reach('a1mid', { r: 4, marker: false });
        g.toast('Hold Shift to run.', { sec: 4 });
        await g.reach('plazaB', { r: 6, marker: false });
      } },

    { id: 'neighbour', at: 'plazaB',
      setup(g) { g.spawn('encarna', 'folk', 'neighbour', { seed: 41, above: true, name: 'Encarna' }); },
      async run(g) {
        const e = g.actor('encarna'); e.face(g.player.pos); g.bark('encarna', 'Espe! Over here!');
        g.objective('Help Encarna with her door', '@encarna');
        await g.reach('@encarna', { r: 2.6 });
        await g.say('neighbour');
        g.player.setPose('kneel');
        let ok = false; while (!ok) ok = await g.lockpick({ pins: 2, kind: 'hierro', title: 'Encarna\'s front door' });
        g.player.setPose(null); g.sfx('door_open', '@encarna'); g.give('duende', 2, { name: 'Encarna owes you one (+2 duende)' });
        await g.say('neighbour_done');
        e.walkTo(g.pt('neighbour').clone().add({ x: 1.6, y: 0, z: 0 })).then(() => e.hide());
      } },

    { id: 'remedios', at: 'plazaB',
      setup(g) { g.despawn('encarna'); },
      async run(g) {
        g.objective('Find the door in the Callejón del Agua', 'wall');
        await g.reach('remedios', { r: 3.2, marker: false });
        await g.say('remedios');
        g.codex('porteros');
      } },

    { id: 'wall', at: 'a2mid',
      setup(g) { g.spawn('madeja', 'madeja', 'madeja', { pose: 'down' }); },
      async run(g) {
        g.objective('Find the door in the Callejón del Agua', 'wall');
        await g.reach('plazaC', { r: 5.5, marker: false });
        g.music('sigilo');
        await g.cine(async () => {
          g.shot([-42.2, 1.5, -49.6], 'postigo', { fov: 34 });
          await g.say('wall');
        });
        // the grinders come down the alley; the lock has to be open before they turn the corner
        g.spawn('amolao', 'amolao', 'grinders', { move: true }).walkTo(g.pt('grindersC'), { speed: 1.15, wait: false });
        g.spawn('chiflo', 'chiflo', g.pt('grinders').clone().add({ x: 1.2, y: 0, z: 0.8 }), { move: true }).walkTo(g.pt('grindersC').clone().add({ x: 0.5, y: 0, z: 1 }), { speed: 1.15, wait: false });
        g.loop('grind', true, '@amolao');
        g.objective('Open the door before they see you', 'postigo');
        for (;;) {
          await g.reach('wall', { r: 2.2, marker: false });
          g.player.faceTo = Math.PI; g.player.setPose('kneel');
          const ok = await g.lockpick({ pins: 3, kind: 'hierro', title: 'A door that is not there', time: 45 });
          g.player.setPose(null); g.player.faceTo = null;
          if (ok) break;
          if (g.actor('amolao').pos.distanceTo(g.player.pos) < 9) await g.fail('The whistle stops, right behind you.');
        }
        g.door('postigo').open(); g.sfx('lock_open'); g.loop('grind', false);
      } },

    { id: 'hide', at: 'inside',
      setup(g) {
        g.door('postigo').open(); g.spawn('madeja', 'madeja', 'inside', { pose: null, follow: { dist: 1.4, speed: 2.2 } });
        if (g.resuming) { g.spawn('amolao', 'amolao', 'grindersC'); g.spawn('chiflo', 'chiflo', g.pt('grindersC').clone().add({ x: 0.5, y: 0, z: 1 })); }
      },
      async run(g) {
        const m = g.actor('madeja'); m.follow(g.player, { dist: 1.4, speed: 2.4 });
        await g.reach('inside', { r: 2.5, marker: false });
        await g.say('inside');
        g.objective('Get out of the light', 'hide');
        // now they hunt: seen is caught
        const route = ['inside', 'pool', 'gate', 'hide2', 'pool', 'inside'];
        g.despawn('amolao', 'chiflo');
        const a = g.enemy('amolao', 'amolao', 'plazaC', { route, sight: 13, run: 4.6, wait: 2.5, speed: 1.3 });
        g.enemy('chiflo', 'chiflo', g.pt('plazaC').clone().add({ x: 0.8, y: 0, z: 0.6 }), { route: ['inside', 'hide2', 'gate', 'pool', 'inside'], sight: 10, run: 4.9, wait: 2, speed: 1.4 });
        await g.until(() => g.world.inZone('dark', g.player.pos) && g.player.light < 0.3, { label: 'in the dark', bot: () => { g.eng.game.hint = { type: 'reach', pos: g.pt('hide') }; } });
        g.eng.game.hint = null; g.objective('Stay in the dark until they go', null);
        g.say('pass', { free: true, cam: 'keep' });
        await g.wait(34);
        g.despawn('amolao', 'chiflo'); g.ui.lineOff?.(); g.music('arriba_noche');
      } },

    { id: 'gate', at: 'hide',
      setup(g) { g.despawn('amolao', 'chiflo'); g.spawn('madeja', 'madeja', 'hide', { follow: { dist: 1.4, speed: 2.4 } }); g.door('postigo').open(); },
      async run(g) {
        const m = g.actor('madeja');
        await g.say('after');
        g.objective('Help Madeja to the door', 'inside');
        await g.reach('inside', { r: 3 });
        await g.cine(async () => {
          m.stop(); await m.walkTo(g.pt('inside')); m.face(Math.PI * 0); g.shot([-42.6, 1.7, -60.4], '@madeja', { fov: 36 });
          await g.wait(0.6); await g.say('shut'); g.codex('llavise');
        });
        m.follow(g.player, { dist: 1.6, speed: 2.4 });
        g.objective('Follow Madeja to the gate', 'gate');
        await g.reach('gate', { r: 3.5 });
        await g.cine(async () => {
          m.stop(); m.walkTo(g.pt('gateLock'), { wait: false });
          g.shot([-38.5, 2.4, -78.2], 'gateLock', { fov: 44, move: [-0.1, 0.02, 0] });
          await g.wait(1.2); await g.say('gate'); g.flag('keys', 1); g.codex('puertas');
          await g.fadeOut(2.2); await g.wait(0.8); await g.say('sleep', { cam: 'keep' });
        });
      } },
  ],
};
