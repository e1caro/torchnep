// node tools/tiendas/pack.mjs <folder of the oven> <name> ...   the oven's raw mesh and three pictures -> assets/tiendas/<name>.glb (meshopt, quantized, WebP) and <name>.webp (the picture for menus)
// Needs @gltf-transform, meshoptimizer and sharp: run it from a folder that has them (NODE_PATH does not reach ES modules): set LLAVISE_TOOLS to it.
import { createRequire } from 'module'; import { pathToFileURL, fileURLToPath } from 'url'; import path from 'path'; import fs from 'fs';
const R = createRequire(path.join(process.env.LLAVISE_TOOLS ?? 'C:/Users/javic/Apps/llavise-tools', 'x.js')), imp = m => import(pathToFileURL(R.resolve(m)).href);
const { NodeIO } = await imp('@gltf-transform/core'), { ALL_EXTENSIONS, EXTTextureWebP } = await imp('@gltf-transform/extensions'), { weld, simplify, meshopt } = await imp('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } = await imp('meshoptimizer'), sharp = R('sharp');
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [src, ...names] = process.argv.slice(2), out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../assets/tiendas'); fs.mkdirSync(out, { recursive: true });
const C = +(process.env.C ?? 768), N = +(process.env.N ?? 512), O = +(process.env.O ?? 256);
for (const a of names) { const [n, keep] = a.split('@');   // name@0.8 keeps eight tenths of the triangles
  const f = s => path.join(src, `${n}_${s}`), doc = await io.read(f('raw.glb')), webp = doc.createExtension(EXTTextureWebP).setRequired(true);
  const tex = async (s, px, q, o = {}) => doc.createTexture(s).setMimeType('image/webp').setImage(new Uint8Array(await (o.sat ? sharp(f(s + '.png')).modulate({ saturation: o.sat }) : sharp(f(s + '.png'))).resize(px, px, { kernel: 'lanczos3' }).webp({ quality: q, effort: 6, smartSubsample: true, ...o }).toBuffer()));
  const m = doc.createMaterial(n).setBaseColorTexture(await tex('c', C, 74, { sat: 1.22 })).setNormalTexture(await tex('n', N, 74)).setMetallicRoughnessTexture(await tex('o', O, 70)).setRoughnessFactor(1).setMetallicFactor(1);
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) p.setMaterial(m);
  await doc.transform(weld(), ...(keep ? [simplify({ simplifier: MeshoptSimplifier, ratio: +keep, error: 0.03 })] : []), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 12, quantizeNormal: 8, quantizeTexcoord: 12 }));
  await io.write(path.join(out, n + '.glb'), doc); if (fs.existsSync(f('thumb.png'))) await sharp(await sharp(f('thumb.png')).trim({ threshold: 8 }).toBuffer()).resize(200, 200, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 80, alphaQuality: 85 }).toFile(path.join(out, n + '.webp'));
  const tri = doc.getRoot().listNodes().filter(q => q.getMesh()).map(q => q.getName() + ' ' + q.getMesh().listPrimitives().reduce((s, p) => s + p.getIndices().getCount() / 3, 0)); console.log(n, (fs.statSync(path.join(out, n + '.glb')).size / 1024).toFixed(0) + ' KB', fs.existsSync(path.join(out, n + '.webp')) ? (fs.statSync(path.join(out, n + '.webp')).size / 1024).toFixed(0) + ' KB' : '', tri.join(', '));
}
