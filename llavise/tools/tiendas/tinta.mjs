// Compiles story/tiendas.ink alone.  node tools/tiendas/tinta.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { Compiler, CompilerOptions } from '../../vendor/inkjs/ink-full.mjs';
const f = new URL('../../story/tiendas.ink', import.meta.url), errs = []; let s; try { s = new Compiler(readFileSync(f, 'utf8'), new CompilerOptions(null, [], false, (m, t) => errs.push(t + ' ' + m))).Compile(); } catch (e) { console.log(errs.join('\n') || e.message); process.exit(1); }
console.log(errs.join('\n') || 'ok'); writeFileSync(new URL('../../story/tiendas.json', import.meta.url), s.ToJson());
