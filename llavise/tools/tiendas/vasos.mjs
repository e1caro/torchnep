// The pictures of the drinks for the menus, taken from the same glasses that are poured in the game.  node tools/tiendas/vasos.mjs [base url]   (needs playwright and the game served)
import { chromium } from 'playwright'; import { writeFileSync } from 'node:fs';
const B = process.argv[2] ?? 'http://127.0.0.1:8815', b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] }), p = await b.newPage({ viewport: { width: 400, height: 400 } });
await p.goto(B + '/?ch=ch10&q=low&unlock'); await p.waitForFunction('window.__llavise?.world?.done', null, { timeout: 70000 });
for (const k of ['cana', 'catavino']) {
  const u = await p.evaluate(async k => {
    const THREE = await import('three'), { B, copa } = await import('./js/tiendas/kit.js'), { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js').catch(() => ({})), e = window.__llavise, R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), S = new THREE.Scene(), C = new THREE.PerspectiveCamera(20, 1, 0.01, 5);
    R.setSize(512, 512); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; const q = new B(e.world.M); copa(q, k, 0, 0, 0, 1); const g = q.group('x'); g.traverse(o => { if (o.isMesh && o.material.name?.includes('ristal')) { o.material = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.28, side: THREE.DoubleSide, clearcoat: 1, specularIntensity: 1, envMapIntensity: 1.6 }); o.renderOrder = 3; } }); S.add(g);
    if (RoomEnvironment) S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.03).texture; const l = new THREE.DirectionalLight(0xfff0d8, 2.2); l.position.set(-1, 2, 2); S.add(l, new THREE.HemisphereLight(0xffffff, 0x806040, 0.9)); const h = k === 'cana' ? 0.14 : 0.166; C.position.set(0, h * 0.5 + 0.12, h * 3.15); C.lookAt(0, h * 0.5, 0); R.render(S, C);
    const c = document.createElement('canvas'); c.width = c.height = 192; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(R.domElement, 0, 0, 192, 192); return c.toDataURL('image/webp', 0.9); }, k);
  writeFileSync(new URL(`../../assets/tiendas/${k}.webp`, import.meta.url), Buffer.from(u.split(',')[1], 'base64')); console.log(k, u.length);
}
await b.close();
