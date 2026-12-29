// node tools/monipodio/cubo.mjs [out=assets/monipodio/cubo.webp]     what the courtyard looks like from the middle of its floor, in six pictures of 128 points side by side (+x -x +y -y +z -z), for the wet floor of the low setting.
// Every value is the root of the light over eight. Needs playwright and the game served at BASE. To be run again when the lamps or the walls of the courtyard change.
import fs from 'fs'; const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright'), out = process.argv[2] ?? 'assets/monipodio/cubo.webp';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('pageerror', e => console.log('ERR', String(e).slice(0, 300)));
await p.goto(`${process.env.BASE ?? 'http://127.0.0.1:8801'}/?ch=ch10b&beat=patio&fast=1&q=high`); await p.waitForFunction('window.__llavise?.world?.done && window.__llavise.ui.inGame', null, { timeout: 90000 }); await p.waitForTimeout(4000);
const s = await p.evaluate(async () => {
  const THREE = await import('three'), E = window.__llavise, g = E.gfx, r = g.renderer, N = 128, K = 512, H = E.world.handles, rt = new THREE.WebGLRenderTarget(K, K, { type: THREE.FloatType, depthBuffer: true }), cv = document.createElement('canvas'); cv.width = N * 6; cv.height = N; const c = cv.getContext('2d'), px = new Float32Array(K * K * 4), at = new THREE.Vector3(18.5, 1.5, 24.3);
  const D = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, -1]], [[0, -1, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]]], vis = [...g.waters, g.actors, g.glow, g.shaftMesh].filter(o => o?.visible); vis.forEach(o => { o.visible = o === g.glow; }); g.assignLights(at, 9); for (let i = 0; i < 20; i++) g.assignLights(at, 0.1);
  for (const [i, [d, u]] of D.entries()) {
    const cam = new THREE.PerspectiveCamera(-90, 1, 0.1, 60); cam.up.set(...u); cam.position.copy(at); cam.lookAt(at.clone().add(new THREE.Vector3(...d))); cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); g.lote?.cull(cam, { plain: true });
    const cc = r.getClearColor(new THREE.Color()), tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(rt); r.clear(); r.render(g.scene, cam); r.readRenderTargetPixels(rt, 0, 0, K, K, px); r.setRenderTarget(null); r.toneMapping = tm;
    const im = c.createImageData(N, N), q = K / N; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let k = 0; k < 3; k++) { let a = 0; for (let v = 0; v < q; v++) for (let w = 0; w < q; w++) a += Math.min(8, px[((y * q + v) * K + x * q + w) * 4 + k]); im.data[(y * N + x) * 4 + k] = Math.round(255 * Math.sqrt(Math.max(0, a / q / q) / 8)); im.data[(y * N + x) * 4 + 3] = 255; }
    c.putImageData(im, i * N, 0);
  }
  vis.forEach(o => { o.visible = true; }); return cv.toDataURL('image/webp', 0.93).split(',')[1];
}); fs.writeFileSync(out, Buffer.from(s, 'base64')); console.log(out, (fs.statSync(out).size / 1024).toFixed(0), 'KB'); await b.close();
