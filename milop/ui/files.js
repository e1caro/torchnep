// What goes with a question: photos, PDFs, documents. Everything is read and made small here, on this device.
import { S, native, h, i, toast } from './base.js';

export const files = []; // { name, thumb, text | images | data, ready }
const most = 4, KINDS = 'image/*,application/pdf,.pdf,.docx,.odt,.txt,.md,.csv,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.oasis.opendocument.text';
let told = () => {};
export const onFiles = fn => { told = fn; };

export function choose() {
  if (native && native.pick) return native.pick(); // with the camera too
  const p = document.createElement('input'); p.type = 'file'; p.multiple = true; p.accept = KINDS;
  p.onchange = () => add(p.files); p.click();
}

export function add(l) {
  for (const f of l) {
    if (files.length >= most) { toast(`Como mucho ${most} archivos a la vez.`, true); break; }
    const x = { name: f.name || 'Foto' }; files.push(x);
    x.ready = read(f, x).catch(e => { drop(files.indexOf(x)); toast(e.say || `No he podido leer «${x.name}».`, true); x.bad = true; }).finally(() => { x.done = true; told(); });
  }
  told();
}
export const drop = k => { if (k >= 0) files.splice(k, 1); told(); };

// taken empties the box and answers what is to be sent, once it is all read.
export async function taken() {
  const l = files.splice(0); told();
  await Promise.all(l.map(x => x.ready));
  return l.filter(x => !x.bad);
}
export const back = l => { files.unshift(...l); told(); };
export const sent = l => l.map(({ name, thumb, text, images, data }) => ({ name, thumb, text, images, data }));

const fail = say => Object.assign(new Error(say), { say });
const b64 = u => u.slice(u.indexOf(',') + 1);

function small(from, w, height, side, quality) {
  const k = Math.min(1, side / Math.max(w, height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(height * k));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(from, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', quality);
}
const side = () => S.kind === 'movil' ? 1024 : 1280;

async function read(f, x) {
  const name = x.name.toLowerCase();
  if (f.type === 'application/pdf' || name.endsWith('.pdf')) return pdf(f, x);
  if (f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|hei[cf]|avif)$/.test(name)) {
    let b; try { b = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { throw fail(`No sé abrir el formato de «${x.name}». Prueba con JPG o PNG.`); }
    x.thumb = small(b, b.width, b.height, 112, .6); x.images = [b64(small(b, b.width, b.height, side(), .86))]; b.close(); return;
  }
  if (f.size > 20e6) throw fail(`«${x.name}» es demasiado grande.`);
  x.data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(b64(r.result)); r.onerror = rej; r.readAsDataURL(f); });
  if (!x.data) throw fail(`«${x.name}» está vacío.`);
}

// A PDF with letters in it gives its text; one that is only pictures of pages, the first pages as pictures.
async function pdf(f, x) {
  const lib = await import('./pdf/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = new URL('pdf/pdf.worker.min.mjs', location.href).href;
  const task = lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()), useWasm: false, wasmUrl: new URL('pdf/', location.href).href, useSystemFonts: true, verbosity: 0 });
  try {
    let d; try { d = await task.promise; } catch (e) { throw fail(e.name === 'PasswordException' ? `«${x.name}» tiene contraseña.` : `«${x.name}» no es un PDF que pueda leer.`); }
    const n = Math.min(d.numPages, 400), pages = []; let len = 0;
    for (let k = 1; k <= n && len < 3e6; k++) {
      const p = await d.getPage(k), t = await p.getTextContent(), s = t.items.map(o => (o.str || '') + (o.hasEOL ? '\n' : '')).join('').trim();
      if (k === 1) x.thumb = small(...await picture(p, 160), 112, .6);
      pages.push(d.numPages > 1 ? `[Página ${k}]\n${s}` : s); len += s.length; p.cleanup();
    }
    if (len >= 25 * Math.min(n, 4)) { x.text = pages.join('\n\n'); return; }
    x.images = [];
    for (let k = 1; k <= Math.min(n, 3); k++) { const p = await d.getPage(k); x.images.push(b64(small(...await picture(p, side()), side(), .86))); p.cleanup(); }
    if (d.numPages > 3) toast(`«${x.name}» es un escaneado de ${d.numPages} páginas: miro las 3 primeras.`);
  } finally { task.destroy(); }
}
async function picture(p, most) {
  const one = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: most / Math.max(one.width, one.height) }), c = document.createElement('canvas');
  c.width = Math.round(v.width); c.height = Math.round(v.height);
  await p.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: v }).promise;
  return [c, c.width, c.height];
}

export const clipped = l => (l || []).length > 0 && h`<div class="clipped">${l.map(x => h`<span class="paper">${x.thumb ? h`<img src="${x.thumb}" alt="">` : i('notas')}<span>${x.name}</span></span>`)}</div>`;
export const askBox = id => h`<form class="ask" data-form="ask">${files.length > 0 && h`<div class="clipped">${files.map((x, k) => h`<span class="paper ${!x.done && 'busy'}">${x.thumb ? h`<img src="${x.thumb}" alt="">` : i('notas')}<span>${x.name}</span><button type="button" data-act="unclip" data-id="${k}" aria-label="Quitar ${x.name}">${i('x')}</button></span>`)}</div>`}<button type="button" class="send clip" data-act="clip-on" title="Añadir una foto o un documento" aria-label="Añadir una foto o un documento">${i('clip')}</button><textarea id="${id}" name="text" rows="1" placeholder="${files.length ? 'Pregunta lo que quieras' : 'Pídeme algo'}" aria-label="Pídeme algo" enterkeyhint="send"></textarea><button class="send go" aria-label="Enviar">${i('send')}</button></form>`;
