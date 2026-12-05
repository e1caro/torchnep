// Copies the Inkline web app (../../inkline) into www/ for the native build.
// Leaves out the icon tools and the offline service worker, which a native app does not use.
import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative, sep } from 'node:path';

const here = fileURLToPath(new URL('..', import.meta.url));
const src = join(here, '..', 'inkline');
const out = join(here, 'www');
const skip = ['tools', 'sw.js', 'README.md'];

rmSync(out, { recursive: true, force: true });
cpSync(src, out, {
  recursive: true,
  filter: p => !skip.includes(relative(src, p).split(sep)[0]),
});
console.log('Copied', src, 'to', out);
