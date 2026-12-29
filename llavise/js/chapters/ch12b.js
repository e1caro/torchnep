// The epilogue — Agosto. Santa Cruz on a working August morning, after either ending. Short: a walk, some good mornings, and a wall.
//   Not a chapter of its own in the menu (hidden: true in chapters/index.js). ?bot&end=open|shut and &flags=... work here as in ch12.
import * as THREE from 'three';
import { inherit, testFlags, testEnd } from './ch12.js';

const { PI, sin, cos } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);
const shut = g => g.flag('fin_end') === 'shut';
const at = (x, z, yaw = 0, y = 0) => Object.assign(V(x, y, z), { yaw });
/** Somebody of Above who cannot see her. */
const blind = (a, on) => { if (on) a.isFolk = true; return a; };

/** The things of this morning that the square does not have by itself. */
function dress(g) {
  const w = g.world, M = w.M, box = (m, s, p) => { const o = new THREE.Mesh(new THREE.BoxGeometry(...s), typeof m === 'string' ? M[m] : m); o.position.set(...p); o.castShadow = o.receiveShadow = true; w.root.add(o); return o; };
  // Encarna's windowsill, a plate, a tortilla with its slice already cut
  const n = g.pt('sill'), pl = new THREE.Group(); box('marmol', [0.32, 0.07, 1], [n.x - 0.12, 0.98, n.z]); box('cal', [0.2, 0.95, 0.8], [n.x - 0.2, 0.475, n.z]);
  const dish = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.09, 0.004], [0.145, 0.022], [0.15, 0.026], [0.14, 0.03], [0.09, 0.013], [0, 0.011]].map(p => new THREE.Vector2(...p)), 26), new THREE.MeshStandardMaterial({ color: 0xf6f3ea, roughness: 0.25 }));
  const tor = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.118, 0.045, 26, 1, false, 0.5, PI * 2 - 0.75), [new THREE.MeshStandardMaterial({ color: 0xe0a93a, roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: 0xc98a26, roughness: 0.55 }), new THREE.MeshStandardMaterial({ color: 0xe8c367, roughness: 0.8 })]); tor.position.y = 0.036;
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.005, 0.19), M.plata); fork.position.set(0.02, 0.005, 0.21); pl.add(dish, tor, fork); pl.position.set(n.x - 0.1, 1.018, n.z); pl.traverse(o => { if (o.isMesh) o.castShadow = true; }); w.root.add(pl); w.handles.plato = pl; pl.visible = shut(g) || g.flag('fin_visto') || g.resuming && false;
  // the postigo is a wall now, and in the wall there is a keyhole
  const wall = box('albero', [1.9, 3, 0.5], [-45, 1.5, -54.62]); wall.name = 'tapiao'; w.blocker([2, 3, 0.5], [-45, 1.5, -54.6]);
  const face = -54.37, plate = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.012, 22).rotateX(PI / 2).scale(1, 1.45, 1), M.bronce), hole = new THREE.Shape(); hole.absarc(0, 0.018, 0.0125, -0.9, PI + 0.9, false); hole.lineTo(-0.011, -0.034); hole.lineTo(0.011, -0.034); hole.closePath();
  const dark = new THREE.Mesh(new THREE.ShapeGeometry(hole, 12), new THREE.MeshBasicMaterial({ color: 0x05060a })); plate.position.set(-45, 1.28, face + 0.006); dark.position.set(-45, 1.28, face + 0.0135); w.root.add(plate, dark); w.points.ojo = V(-45, 1.28, face); w.handles.ojo = dark;
}
/** The red thread, one turn or two, on her right wrist. */
function thread(g, turns) {
  const h = g.player.char?.handR, hand = h?.parent, arm = hand?.parent; if (!arm?.isBone || g.world.handles.hilo) return; g.player.char.root.updateMatrixWorld(true);
  const elbow = hand.worldToLocal(arm.getWorldPosition(V(0, 0, 0))).normalize(), m = new THREE.MeshStandardMaterial({ color: 0xc01824, roughness: 0.8, emissive: 0x3a0206 }), t = g.world.handles.hilo = new THREE.Group();   // the wrist is the hand's own bone; the thread goes round the line to the elbow
  for (let i = 0; i < turns; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0036, 6, 22), m); r.position.z = 0.012 - i * 0.011; r.rotation.x = i * 0.12; t.add(r); }
  t.position.copy(elbow).multiplyScalar(-0.022); t.quaternion.setFromUnitVectors(V(0, 0, 1), elbow); for (const o of [...hand.children]) if (o.name === 'hilo') hand.remove(o); t.name = 'hilo'; hand.add(t);
}

export default {
  title: 'Agosto', sub: 'Barrio de Santa Cruz · un martes, a las diez de la mañana', district: 'santacruz', variant: 'day', music: 'agosto', start: 'puertaCasa', next: null,

  setup(g) {
    testFlags(g); const o = inherit(g); if (g.flag('ending') === undefined) g.flag('ending', testEnd()); const end = g.flag('ending') === 'shut' ? 'shut' : 'open'; g.flag('fin_end', end);
    g.flag('fin_visto', end === 'open' && o.reg !== 'written' && (o.wish === 'home' || o.reg === 'struck' || !o.reg)); const seen = g.flag('fin_visto');
    const P = g.world.points; P.puertaCasa = at(-15.5, -36.2, -PI / 2); P.sill = at(-17.05, 33.4); P.sillStand = at(-16, 33.4, -PI / 2); P.manolo = at(-13.5, -31.1, -PI * 0.7); P.sol = at(-10.6, 30, PI * 0.1); P.nino = at(-1.1, 22.9, 0.8 - PI); P.tiesoE = at(14.1, 118.7, 0.3 + PI); P.muroL = at(-43.7, -51.2);
    dress(g); g.mood('day'); g.loop('cicadas', true, 'plazaB'); g.loop('crowd', true, 'plazaB'); thread(g, end === 'open' ? 2 : 1);
    blind(g.spawn('manolo', 'folk', 'manolo', { above: true, sex: 'm', seed: 14, name: 'Manolo', fixed: true }), !seen); blind(g.spawn('encarna', 'folk', 'neighbour', { above: true, sex: 'f', seed: 9, name: 'Encarna' }), !seen);
    g.spawn('remedios', 'mendigo', 'remedios', { pose: 'sit', fixed: true }); g.spawn('nino', 'mendigo', 'nino', { fixed: true }); g.spawn('tieso', 'tieso', 'tiesoE', { fixed: true });
    if (end === 'open') g.spawn('jubilado', 'folk', 'sol', { above: true, sex: 'm', seed: 52, name: 'Ortiz', pose: 'sit', fixed: true });
    if (end === 'shut') g.safe(true);
  },

  beats: [
    { id: 'casa', at: 'puertaCasa',
      async run(g) {
        await g.cine(async () => { g.shot([-11.5, 1.7, -31.3], [-16.3, 1.5, -36], { fov: 44, move: [-0.1, 0, -0.08] }); await g.wait(1.4); await g.say('casa'); });
        g.objective('Echa la llave de tu casa'); await g.use('casa', { at: V(-16.6, 1.1, -36.2), label: 'Echar la llave', r: 2.2 }); g.objective(null); g.player.setPose('kneel');
        while (!await g.lockpick({ pins: 3, kind: 'bronce', title: 'Tu casa', reverse: true, pause: false, id: 'ch12b/casa' })) await g.wait(0.2); g.player.setPose(null); g.sfx('lock_shut'); await g.say('casa_cerrada');
        const m = g.actor('manolo'); m.face(g.player.pos); await g.wait(0.4); await g.say('manolo'); g.objective('Ve a ver a la moto', 'moto'); await g.reach('moto', { r: 2.4 }); g.objective(null);
      } },
    { id: 'moto', at: 'moto',
      async run(g) { g.player.faceTo = Math.atan2(-72.9 - g.player.pos.x, 20.7 - g.player.pos.z); await g.say('moto'); g.player.faceTo = null; g.objective('Da los buenos días en la plaza', 'remedios'); await g.reach('remedios', { r: 2.3 }); g.objective(null); } },
    { id: 'plaza', at: 'plazaB',
      setup(g) { g.world.handles.plato.visible = shut(g) || g.flag('fin_visto') || g.resuming; },
      async run(g) {
        bg(g.say('nino', { free: true, cam: 'keep' })); await g.wait(2); g.music('mendigos'); await g.say('remedios');
        if (!shut(g)) { const o = g.actor('jubilado'); g.objective('Hay un hombre al sol', 'sol'); await g.use('ortiz', { at: '@jubilado', label: 'Dar los buenos días', r: 2.3 }); o.talk = false; await g.say('ortiz', {}); }
        g.objective('En el poyete de la Encarna hay algo', 'sillStand'); await g.reach('sillStand', { r: 2.6 }); g.actor('encarna').face(g.flag('fin_visto') ? g.player.pos : g.pt('sill')); g.world.handles.plato.visible = true; g.sfx('ui_ok'); await g.say('encarna');
        await g.use('tortilla', { at: V(-16.9, 1, 33.4), label: 'Coger un pinchito', r: 2.2 }); g.player.setPose('throw'); await g.wait(0.6); g.player.setPose(null); g.world.handles.plato.children[1].scale.setScalar(0.8); await g.say('tortilla'); g.objective('El Tieso está en su puerta', 'tiesoE'); await g.reach('tiesoE', { r: 2.5 }); g.objective(null);
      } },
    { id: 'tieso', at: 'plazaE',
      async run(g) { g.actor('tieso').face(g.player.pos); g.music('mendigos'); await g.say('tieso'); g.objective('Date una vuelta por el Callejón del Agua', 'wall'); await g.reach('wall', { r: 2.2 }); g.objective(null); } },
    { id: 'muro', at: 'wall',
      async run(g) {
        const p = g.player; await g.say('muro'); await g.use('ojo', { at: V(-45, 1.2, -54.2), label: 'Mirar la pared', r: 2.4 }); if (shut(g)) g.spawn('madeja', 'madeja', at(-45, -62), { hidden: true, fixed: true }); g.music('titulo', { now: true }); g.loop('cicadas', false);
        await g.cine(async () => {
          await g.fadeOut(0.3); p.teleport(V(-45.32, 0, -53.78), PI); p.setPose(null); g.shot([-43.5, 1.65, -52.1], [-45.1, 1.3, -54.2], { fov: 36, move: [-0.05, -0.01, -0.06] }); await g.fadeIn(0.5); await g.wait(1); await g.say('ojo'); await g.wait(0.6);
          p.setPose('point'); g.shot([-44.3, 1.44, -53.45], 'ojo', { fov: 38, move: [-0.03, -0.008, -0.05] }); await g.wait(1);
          // bring her hand, wherever this pose puts it, to the keyhole
          const h = p.char?.handR?.getWorldPosition?.(V(0, 0, 0)), o = g.pt('ojo'); if (h) p.teleport(V(p.pos.x + o.x - 0.05 - h.x, 0, p.pos.z + o.z + 0.09 - h.z), PI); await g.wait(3); g.sfx('key_jingle', null, { vol: 0.4 }); await g.wait(1.6); await g.title('No me ha dejao.', '', 5); await g.fadeOut(2.2); p.setPose(null);
        });
        await g.credits(CREDITS);
      } },
  ],
};
const bg = p => { p?.catch?.(() => {}); };

const CREDITS = ['Llavisé', '# Una historia de la Sevilla de Abajo', '',
  '# De dónde sale', ['«Maese Pérez el organista»', 'Gustavo Adolfo Bécquer, 1861'], ['«Rinconete y Cortadillo»', 'Miguel de Cervantes, 1613'], ['«Cartas de España»', 'José María Blanco White, 1822'], ['Las leyendas', 'de Sevilla, que son de to el mundo'], ['La perra gorda', 'el león de los diez céntimos de 1870, y lo que vio la gente'], ['Los aguaduchos de la Alameda', 'Sevillapedia'], ['El cuélebre', 'de Asturias, y perdón por la calor'], ['Neil Gaiman', 'por las ganas de mirar debajo'], '',
  '# El plano', ['Las calles y las casas de Sevilla', '© OpenStreetMap contributors, Overture Maps Foundation · ODbL'], '',
  '# Las personas', ['Microsoft Rocketbox', 'avatares y movimientos · © 2020 Microsoft · licencia MIT'], ['MHR, Momentum Human Rig', 'la hechura de las manos, retallada · © Meta Platforms, Inc. · Apache 2.0'], ['ICT-FaceKit', 'las medidas de las caras · © 2020 USC Institute for Creative Technologies · MIT'], ['NVIDIA Warp', 'el taller de costura · © NVIDIA · Apache 2.0'], ['Poly Haven y ambientCG', 'los tejidos · CC0'], '',
  '# El mundo', ['three.js', '© los autores de three.js · MIT'], ['postprocessing', '© Raoul van Rüschen · zlib'], ['N8AO', 'N8programs · CC0'], ['Effekseer', '© Effekseer Project · MIT'], ['meshoptimizer', '© Arseny Kapoulkine · MIT'], ['Sculta', '© sus autores · MIT'], ['tween.js', '© sus autores · MIT'], ['FidelityFX Super Resolution 1', '© 2021 Advanced Micro Devices · MIT'], '',
  '# Lo que pesa y lo que anda', ['Jolt Physics (JoltPhysics.js)', '© Jorrit Rouwe y colaboradores · MIT'], ['recast-navigation-js', '© Isaac Mason · MIT'], ['Yuka', '© sus autores · MIT'], '',
  '# Lo que se dice y lo que suena', ['inkjs / ink', '© sus autores e inkle Ltd. · MIT'], ['Tone.js', '© Yotam Mann · MIT'], ['nipplejs', '© Yoann Moinet · MIT'], '',
  '# La música', ['Instrumentos grabaos, de dominio público (CC0)', 'FreePats Spanish Classical Guitar · FreePats World and Rare Percussion · VCSL, Versilian Studios · VSCO 2 Community Edition'], ['Las voces del coro, de MuseScore_General', 'FluidR3, © 2000-2002, 2008 Frank Wen · mono, © 2014-2017 Michael Cowgill · adaptación, © 2018-2019 S. Christian Collins · MIT'], '',
  '# El andar y la cámara', ['Gait Motion', 'na-bey · MIT'], ['Motion-Matching', '© Daniel Holden · MIT'], ['Pasos capturaos', 'Microsoft Rocketbox · © 2020 Microsoft · MIT'], ['The 100STYLE Dataset - Ian Mason', 'CC BY 4.0 · recortao y pasao a otro esqueleto'], ['De mirar cómo lo hacen', 'ecctrl, de pmndrs · camera-controls, de Yomotsu'], '',
  '# Las letras', ['Ibarra Real Nova', 'José María Ribagorda · SIL OFL'], ['Vidaloka, en los azulejos', 'Cyreal · SIL OFL'], '',
  '# Gracias a', 'to el que alguna vez contó una leyenda de Sevilla como si fuera verdá', 'y a quien le da los buenos días al de la puerta', '', '', 'Ya avisé.'];
