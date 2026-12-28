import fs from 'fs';
const leb = (b, p) => { let r = 0, s = 0, x; do { x = b[p++]; r |= (x & 127) << s; s += 7; } while (x & 128); return [r >>> 0, p]; };
for (const f of process.argv.slice(2)) { const t = fs.readFileSync(f, 'latin1'); let i = 0, k = 0; while ((i = t.indexOf('AGFzbQ', i)) >= 0) { let j = i; while (/[A-Za-z0-9+/=]/.test(t[j])) j++; const buf = Buffer.from(t.slice(i, j), 'base64'); i = j; let p = 8;
  console.log(f.split('/').slice(-2).join('/'), '#' + k++, (buf.length / 1e6).toFixed(2), 'MB wasm; text before:', JSON.stringify(t.slice(Math.max(0, i - (j - i) - 60), i - (j - i))).slice(-70));
  while (p < buf.length) { const id = buf[p++]; let [len, q] = leb(buf, p); const end = q + len;
    if (id === 5) { let [n, r] = leb(buf, q); const fl = buf[r++]; let ini, mx; [ini, r] = leb(buf, r); if (fl & 1) [mx, r] = leb(buf, r); console.log('   memory: initial', ini / 16, 'MB, max', mx / 16, 'MB flags', fl); }
    if (id === 0) { let [l, r] = leb(buf, q); const nm = buf.slice(r, r + l).toString(); if (nm === 'producers' || nm === 'target_features') console.log('   custom', nm); }
    p = end; } } if (!k) console.log(f, 'none'); }
