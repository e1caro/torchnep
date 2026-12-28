// Step 3: moves_<f|m>.json from Blender -> assets/people/moves_<f|m>.glb (clips only, 16-bit, meshopt) and moves.json (speeds, loops, masks).
//   node pack.mjs <blenderOutDir> [assetsDir]
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import fs from 'fs';
await MeshoptDecoder.ready; await MeshoptEncoder.ready; const [src, dst = new URL('../../assets/people', import.meta.url).pathname] = process.argv.slice(2), META = {};
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
for (const s of ['f', 'm']) {
  const J = JSON.parse(fs.readFileSync(`${src}/moves_${s}.json`)), d = new Document(), b = d.createBuffer(), sc = d.createScene(), N = {}, T = {}; META[s] = J.meta; d.getRoot().getAsset().copyright = 'Llavisé: made with Blender by tools/anim; trunk of the walks after Microsoft Rocketbox (c) 2020 Microsoft, MIT';
  const node = n => N[n] ??= (() => { const x = d.createNode(n); sc.addChild(x); return x; })(), acc = (t, a, nrm) => d.createAccessor().setType(t).setArray(a).setNormalized(!!nrm).setBuffer(b), time = t => T[t.join()] ??= acc('SCALAR', new Float32Array(t));
  for (const [name, c] of Object.entries(J.clips)) { const an = d.createAnimation(name), put = (n, path, t, a) => { const S = d.createAnimationSampler().setInput(time(t)).setOutput(a).setInterpolation('LINEAR'); an.addSampler(S).addChannel(d.createAnimationChannel().setTargetNode(node(n)).setTargetPath(path).setSampler(S)); };
    for (const [n, q] of Object.entries(c.q)) { for (let i = 4; i < q.length; i += 4) if (q[i] * q[i - 4] + q[i + 1] * q[i - 3] + q[i + 2] * q[i - 2] + q[i + 3] * q[i - 1] < 0) for (let k = 0; k < 4; k++) q[i + k] *= -1; let still = true; for (let i = 4; i < q.length && still; i++) if (Math.abs(q[i] - q[i % 4]) > 0.0015) still = false; const v = still ? q.slice(0, 4) : q; put(n, 'rotation', still ? [0] : c.t, acc('VEC4', Int16Array.from(v, x => Math.round(Math.max(-1, Math.min(1, x)) * 32767)), true)); }
    if (c.p) put('Bip01 Pelvis', 'translation', c.t, acc('VEC3', new Float32Array(c.p))); }
  d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); const bin = await io.writeBinary(d); fs.writeFileSync(`${dst}/moves_${s}.glb`, bin); console.log(s, Object.keys(J.clips).length, 'clips', (bin.length / 1024).toFixed(0), 'KB');
}
fs.writeFileSync(`${dst}/moves.json`, JSON.stringify(META));
