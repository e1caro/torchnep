// Compiles every story/*.ink to story/*.json with inkjs and reports errors.  node tools/build_story.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), { Compiler, CompilerOptions } = await import(pathToFileURL(join(root, 'vendor/inkjs/ink-full.mjs')));
let bad = 0, lines = 0, words = 0;
for (const f of readdirSync(join(root, 'story')).filter(f => f.endsWith('.ink')).sort()) {
  const src = readFileSync(join(root, 'story', f), 'utf8'), errs = [];
  try {
    const c = new Compiler(src, new CompilerOptions(null, [], false, (m, t) => { if (t !== 0) errs.push(m); }));
    const story = c.Compile(); if (!story || errs.some(e => /^ERROR/i.test(e))) throw new Error(errs.join('\n') || 'did not compile');
    writeFileSync(join(root, 'story', f.replace(/\.ink$/, '.json')), story.ToJson());
    const said = src.split('\n').filter(l => /^\s*[*+-]?\s*(\[[^\]]*\]\s*)?[A-ZÁÉÍÓÚÑ¡¿][^:]{0,27}:\s+\S/.test(l) && !/^\s*(VAR|\/\/)/.test(l)); lines += said.length; words += said.join(' ').split(/\s+/).length;
    console.log('ok  ', f, said.length, 'lines', errs.length ? '\n     ' + errs.join('\n     ') : '');
  } catch (e) { bad++; console.log('FAIL', f, '\n     ' + String(e.message).split('\n').join('\n     ')); }
}
console.log(`${lines} spoken lines, about ${words} words`); process.exit(bad ? 1 : 0);
