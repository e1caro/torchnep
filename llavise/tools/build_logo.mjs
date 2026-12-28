// node tools/build_logo.mjs: writes the tiled title (js/azulejo.js, logoSVG) into the loading screen of index.html, which must show before any script runs.
import { readFileSync, writeFileSync } from 'fs'; import { logoSVG } from '../js/azulejo.js';
const f = new URL('../index.html', import.meta.url), s = readFileSync(f, 'utf8'), a = '<!-- logo -->', b = '<!-- /logo -->', i = s.indexOf(a), j = s.indexOf(b);
if (i < 0 || j < 0) throw new Error('no logo marks in index.html'); writeFileSync(f, s.slice(0, i + a.length) + logoSVG({ bisque: true, id: 'az-logo' }).svg + s.slice(j)); console.log('logo written');
