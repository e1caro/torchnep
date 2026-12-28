// Step 1 of the animation pipeline: unpack what Blender cannot read (meshopt, quantised) into plain arrays.
//   node prep.mjs <outDir> [body,body...]      reads ../../assets/people, needs @gltf-transform/core + /extensions + meshoptimizer on the module path
// Writes clips_<f|m>.json (captured clips resampled at 30 frames a second) and mesh_<part>.json (positions, triangles, joints, weights).
import { fileURLToPath } from 'url'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import fs from 'fs';
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [out, list = 'b_jacket,b_sotana,b_ropilla,b_hombreras,b_m3,b_f3'] = process.argv.slice(2), P = fileURLToPath(new URL('../../assets/people/', import.meta.url)); fs.mkdirSync(out, { recursive: true });
const r4 = a => Array.from(a, x => Math.round(x * 1e5) / 1e5), nlerp = (a, b, t) => { const d = a.reduce((s, x, i) => s + x * b[i], 0) < 0 ? -1 : 1, q = a.map((x, i) => x + (d * b[i] - x) * t), l = Math.hypot(...q); return q.map(x => x / l); };
for (const s of ['f', 'm']) {
  const C = {}; for (const a of (await io.read(`${P}anims_${s}.glb`)).getRoot().listAnimations()) {
    if (!['walk', 'stroll', 'idle', 'idle_breathe', 'talk'].includes(a.getName())) continue; const T = {}; let end = 0;
    for (const c of a.listChannels()) end = Math.max(end, c.getSampler().getInput().getMax([])[0]); const n = Math.round(end * 30) + 1;
    for (const c of a.listChannels()) { const S = c.getSampler(), I = S.getInput(), O = S.getOutput(), rot = c.getTargetPath() === 'rotation', k = c.getTargetNode().getName() + (rot ? '|q' : c.getTargetPath() === 'translation' ? '|t' : '|s'), v = []; let j = 0;
      for (let i = 0; i < n; i++) { const t = Math.min(end, i / 30); while (j < I.getCount() - 2 && I.getScalar(j + 1) < t) j++; const t0 = I.getScalar(j), t1 = I.getCount() > 1 ? I.getScalar(j + 1) : t0 + 1, u = Math.max(0, Math.min(1, (t - t0) / (t1 - t0 || 1))), A = O.getElement(j, []), B = O.getElement(Math.min(j + 1, O.getCount() - 1), []); v.push(...r4(rot ? nlerp(A, B, u) : A.map((x, i) => x + (B[i] - x) * u))); }
      T[k] = v; }
    C[a.getName()] = { n, dur: end, tracks: T }; }
  fs.writeFileSync(`${out}/clips_${s}.json`, JSON.stringify(C)); console.log(s, Object.entries(C).map(([k, v]) => k + ' ' + v.n).join(', '));
}
for (const b of list.split(',').filter(Boolean)) { const d = await io.read(`${P}${b}.glb`), L = [];
  for (const n of d.getRoot().listNodes()) if (n.getMesh()) for (const p of n.getMesh().listPrimitives()) { const g = k => { const a = p.getAttribute(k), o = [], e = []; for (let i = 0; i < a.getCount(); i++) o.push(...a.getElement(i, e)); return o; }, M = n.getWorldMatrix(), pos = g('POSITION'), sk = n.getSkin(); 
    L.push({ name: p.getMaterial()?.getName(), matrix: M, pos: r4(pos), idx: Array.from(p.getIndices().getArray()), joints: g('JOINTS_0'), weights: r4(g('WEIGHTS_0')), names: sk?.listJoints().map(j => j.getName()) }); }
  fs.writeFileSync(`${out}/mesh_${b}.json`, JSON.stringify(L)); console.log(b, L.map(x => `${x.name} ${x.pos.length / 3}v ${x.names?.length}j y ${Math.min(...x.pos.filter((_, i) => i % 3 === 1)).toFixed(2)}..${Math.max(...x.pos.filter((_, i) => i % 3 === 1)).toFixed(2)}`)); }
