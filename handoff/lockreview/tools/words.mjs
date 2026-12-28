import fs from 'node:fs';
const src = fs.readFileSync('/home/user/torchnep/llavise/js/lock.js', 'utf8').split('\n');
const strs = []; src.forEach((l, i) => { if (i < 14) return; const cut = l.replace(/\/\/ .*$/, ''); for (const m of cut.matchAll(/'((?:[^'\\]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)) { const s = m[1] ?? m[2]; if (/[a-záéíóúñ]{3,} [a-záéíóúñ]/i.test(s) || /^[A-ZÁÉÍÓÚ¡¿][a-záéíóúñ]+[.!?]?$/.test(s)) strs.push([i + 1, s]); } });
const bad = /(^|[^a-záéíóúñ])(muy|todo|toda|todos|todas|nada|para|lado|lados|usted|mitad|verdad|[a-záéíóúñ]+(?:ado|ada|ados|adas|ido|idos|idas))(?![a-záéíóúñ])/gi;
for (const [n, s] of strs) { const hits = [...s.matchAll(bad)].map(m => m[2]); if (hits.length) console.log(n + ': [' + hits.join(', ') + '] ' + s); }
console.log('strings:', strs.length, 'longest:'); for (const [n, s] of strs.filter(x => !/^\d/.test(x[1])).sort((a, b) => b[1].length - a[1].length).slice(0, 12)) console.log(' ', n, s.replace(/\*\*/g, '').length, s.slice(0, 150));
