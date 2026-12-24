// Draws the icons and the pictures of the phone's widgets with the shaders of the interface, so that the drop is the
// same everywhere. Needs Playwright with Chromium:   node pictures.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, 'ui', f), 'utf8');
const water = read('water.js'), themes = read('themes.js').replace('export const', 'const');
const noise = /const NOISE = `([\s\S]*?)`;/.exec(water)[1], back = /const BACK = `([\s\S]*?)`;/.exec(water)[1].replace('${NOISE}', noise);
// Closer than in the interface, and without the rings around it.
const drop = zoom => /const DROP = `([\s\S]*?)`;/.exec(water)[1].replaceAll('4.7', zoom.toFixed(2)).replace('w*=smoothstep(px*2.2', 'w*=0.*smoothstep(px*2.2');

function inPage(themes, back, drops) {
  const T = new Function(themes + ';return THEMES')(), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function run(src, w, h, set) {
    const c = canvas(w, h), gl = c.getContext('webgl', { alpha: true, preserveDrawingBuffer: true }); gl.getExtension('OES_standard_derivatives'); const p = gl.createProgram();
    for (const [k, s] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, src]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
    gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(p, 'p'), u = n => gl.getUniformLocation(p, n); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); gl.viewport(0, 0, w, h); gl.uniform2f(u('r'), w, h); set(gl, u); gl.drawArrays(gl.TRIANGLES, 0, 3); return c;
  }
  const small = (c, w, h) => { while (c.width > 2 * w) { const d = canvas(c.width >> 1, c.height >> 1), g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, d.width, d.height); c = d; } const d = canvas(w, h), g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); return d; };
  const ball = (look, size, t, glow = 0, v = 0) => { const s = T[look]; return small(run(drops, 1024, 1024, (gl, u) => { gl.uniform3fv(u('k'), s.drop.flatMap(rgb)); gl.uniform3fv(u('g'), rgb(s.glow)); gl.uniform3fv(u('m'), s.stuff); gl.uniform1f(u('q'), glow); gl.uniform1f(u('t'), t); gl.uniform1f(u('f'), 0); gl.uniform1f(u('v'), v); gl.uniform1f(u('a'), 0); }), size, size); };
  const scene = (look, w, h, t = 3.1) => { const s = T[look]; return run(back, w, h, (gl, u) => { gl.uniform3fv(u('k'), s.back.flatMap(rgb)); gl.uniform1f(u('w'), s.scene); gl.uniform1f(u('t'), t); gl.uniform2f(u('c'), .5, .3); }); };
  // The drop alone, at a moment when it is round, from edge to edge of what the icon lets it have.
  const full = ball('laguna', 1024, 31.5), box = (() => { const d = full.getContext('2d').getImageData(0, 0, 1024, 1024).data; let a = 1024, b = 0, c = 1024, e = 0; for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) if (d[(y * 1024 + x) * 4 + 3] > 60) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); e = Math.max(e, y); } return [a, c, b - a + 1, e - c + 1]; })();
  function alone(size, wide = size, c = canvas(size, size)) {
    let from = canvas(box[2], box[3]); from.getContext('2d').drawImage(full, -box[0], -box[1]);
    const k = wide / Math.max(box[2], box[3]), w = box[2] * k, h = box[3] * k, g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(small(from, Math.round(w), Math.round(h)), (size - w) / 2, (size - h) / 2, w, h); return c;
  }
  const out = {}, png = c => c.toDataURL('image/png'), T0 = { laguna: 22.1, aurora: 1.7, mercurio: 11.9, nube: 22.1, brasa: 28.9, tinta: 20.4 };
  out['ui/icon.png'] = png(alone(128)); out['desktop/winres/icon.png'] = png(alone(256));
  for (const s of [16, 20, 24, 32, 48, 64]) out['ico/' + s] = png(alone(s));
  // Each phone cuts the icons to a shape of its own: the drop fills it, and what is left in the corners is more of the drop.
  out['android/res/drawable-nodpi/ic_front.png'] = png(alone(432, 340, alone(432, 640)));
  for (const look of Object.keys(T)) {
    out[`android/res/drawable-nodpi/drop_${look}.png`] = png(ball(look, 192, T0[look]));
    out[`android/res/drawable-nodpi/scene_${look}.webp`] = (T[look].fine ? scene(look, 900, 1000) : small(scene(look, 900, 1000), 450, 500)).toDataURL('image/webp', .86);
  }
  return out;
}

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  const out = await p.evaluate(`(${inPage})(${JSON.stringify(themes)},${JSON.stringify(back)},${JSON.stringify(drop(2.3))})`); await b.close();
  const ico = Object.keys(out).filter(k => k.startsWith('ico/')).map(k => ({ s: +k.slice(4), d: Buffer.from(out[k].split(',')[1], 'base64') }));
  const head = Buffer.alloc(6 + 16 * ico.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(ico.length, 4); let at = head.length;
  ico.forEach((x, i) => { const o = 6 + 16 * i; head[o] = head[o + 1] = x.s; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(x.d.length, o + 8); head.writeUInt32LE(at, o + 12); at += x.d.length; });
  fs.writeFileSync(path.join(__dirname, 'desktop/winres/tray.ico'), Buffer.concat([head, ...ico.map(x => x.d)]));
  for (const [k, v] of Object.entries(out)) if (!k.startsWith('ico/')) { const f = path.join(__dirname, k); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(v.split(',')[1], 'base64')); console.log(k, fs.statSync(f).size); }
})();
