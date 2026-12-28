// Step 1 of the sculpting pipeline: unpack heads (meshopt, WebP) into plain arrays and PNG that Blender and numpy read.
//   node saca.mjs <outDir> <people folder> name,name...      needs @gltf-transform/core + /extensions, meshoptimizer and sharp on the module path
// Writes <outDir>/<name>/meta.json, <part>_<attribute>.bin (float32; indices uint32) and <part>_<c|n|r>.png
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder } from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'fs';
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }), [out, src, names] = process.argv.slice(2);
await Promise.all(names.split(',').map(async name => {
  const d = await io.read(`${src}/${name}.glb`), dir = `${out}/${name}`, meta = {}; fs.mkdirSync(dir, { recursive: true });
  for (const n of d.getRoot().listNodes()) if (n.getMesh()) for (const p of n.getMesh().listPrimitives()) {
    const m = p.getMaterial(), key = m.getName().match(/hair|beard|head|body/)?.[0] ?? n.getName(), M = n.getWorldMatrix(), g = (a, pos) => { const e = [], k = a.getElementSize(), o = new Float32Array(a.getCount() * k); for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); if (pos) for (let j = 0; j < 3; j++) o[i * 3 + j] = M[j] * e[0] + M[4 + j] * e[1] + M[8 + j] * e[2] + (pos > 0 ? M[12 + j] : 0); else o.set(e.slice(0, k), i * k); } return o; }, put = (nm, a) => fs.writeFileSync(`${dir}/${key}_${nm}.bin`, Buffer.from(a.buffer));
    put('pos', g(p.getAttribute('POSITION'), 1)); put('nrm', g(p.getAttribute('NORMAL'))); put('uv', g(p.getAttribute('TEXCOORD_0'))); put('joints', g(p.getAttribute('JOINTS_0'))); put('weights', g(p.getAttribute('WEIGHTS_0'))); if (p.getAttribute('COLOR_0')) put('col', g(p.getAttribute('COLOR_0'))); put('idx', Uint32Array.from(p.getIndices().getArray()));
    const T = n.getMesh().getExtras().targetNames ?? []; p.listTargets().forEach((t, i) => put('m_' + T[i], g(t.getAttribute('POSITION'), -1)));
    const tx = { c: m.getBaseColorTexture(), n: m.getNormalTexture(), r: m.getMetallicRoughnessTexture() }; for (const [k, t] of Object.entries(tx)) if (t) await sharp(Buffer.from(t.getImage())).png({ compressionLevel: 3 }).toFile(`${dir}/${key}_${k}.png`);
    meta[key] = { morphs: p.listTargets().length ? T : [], color: p.getAttribute('COLOR_0')?.getElementSize() ?? 0, tex: Object.keys(tx).filter(k => tx[k]) };
  }
  fs.writeFileSync(`${dir}/meta.json`, JSON.stringify(meta)); console.log(name, JSON.stringify(Object.fromEntries(Object.entries(meta).map(([k, v]) => [k, v.tex.join('') + v.morphs.length + 'c' + v.color]))));
}));
