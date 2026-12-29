// The rebuilt walks (marcha.py) into assets/people/moves_<f|m>.glb and moves.json; the acts already there stay as they are.   node pack_gaits.mjs <outdir of marcha.py> [assets/people]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'; import { prune } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import fs from 'fs'; import { fileURLToPath } from 'url';
await MeshoptDecoder.ready; await MeshoptEncoder.ready; const [src, dst = fileURLToPath(new URL('../../assets/people', import.meta.url))] = process.argv.slice(2), META = JSON.parse(fs.readFileSync(`${dst}/moves.json`));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
for (const s of ['f', 'm']) {
  const J = JSON.parse(fs.readFileSync(`${src}/gaits_${s}.json`)), d = await io.read(`${dst}/moves_${s}.glb`), b = d.getRoot().listBuffers()[0], N = {}, T = {}; for (const n of d.getRoot().listNodes()) N[n.getName()] = n;
  const acc = (t, a, nrm) => d.createAccessor().setType(t).setArray(a).setNormalized(!!nrm).setBuffer(b), time = t => T[t.join()] ??= acc('SCALAR', new Float32Array(t));
  for (const [name, c] of Object.entries(J.clips)) { d.getRoot().listAnimations().find(a => a.getName() === name)?.dispose(); META[s][name] = J.meta[name];
    const an = d.createAnimation(name), put = (n, path, t, a) => { const S = d.createAnimationSampler().setInput(time(t)).setOutput(a).setInterpolation('LINEAR'); an.addSampler(S).addChannel(d.createAnimationChannel().setTargetNode(N[n]).setTargetPath(path).setSampler(S)); };
    for (const [n, q] of Object.entries(c.q)) { if (!N[n]) { console.log('no node', n); continue; } for (let i = 4; i < q.length; i += 4) if (q[i] * q[i - 4] + q[i + 1] * q[i - 3] + q[i + 2] * q[i - 2] + q[i + 3] * q[i - 1] < 0) for (let k = 0; k < 4; k++) q[i + k] *= -1; let still = true; for (let i = 4; i < q.length && still; i++) if (Math.abs(q[i] - q[i % 4]) > 0.0015) still = false; const v = still ? q.slice(0, 4) : q; put(n, 'rotation', still ? [0] : c.t, acc('VEC4', Int16Array.from(v, x => Math.round(Math.max(-1, Math.min(1, x)) * 32767)), true)); }
    put('Bip01 Pelvis', 'translation', c.t, acc('VEC3', new Float32Array(c.p))); }
  await d.transform(prune()); d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); const bin = await io.writeBinary(d); fs.writeFileSync(`${dst}/moves_${s}.glb`, bin); console.log(s, d.getRoot().listAnimations().length, 'clips', (bin.length / 1024).toFixed(0), 'KB');
}
fs.writeFileSync(`${dst}/moves.json`, JSON.stringify(META));
