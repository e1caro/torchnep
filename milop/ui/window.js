// The window of a computer has no bar of its own: the page reaches the top, and here are the three buttons and what else
// a bar does. It is moved by the top, two clicks there make it large, and its edges stretch it. What the window is told
// are the words of the library that opens it (Wails). In a browser, or on the phone, nothing of this is there.
import { h } from './base.js';

const line = d => h`<svg viewBox="0 0 10 10" aria-hidden="true"><path d="${d}"/></svg>`;
const small = line('M0 5.5h10'), large = line('M.5.5h9v9h-9z'), back = line('M.5 2.5h7v7h-7zM2.5 2.5v-2h7v7h-2'), shut = line('M0 0l10 10M10 0 0 10');

export function ownWindow() {
  const it = window.chrome && window.chrome.webview; if (!it) return;
  const tell = s => it.postMessage(s), root = document.documentElement;
  window.wails = window.wails || { flags: {} }; // the library writes there, as if the page were one of its own
  // Large is the whole screen, from its corner: one as big as that but moved is not.
  const full = () => outerWidth >= screen.availWidth && outerHeight >= screen.availHeight && screenX <= (screen.availLeft || 0) + 2 && screenY <= (screen.availTop || 0) + 2;
  const bar = document.createElement('div'); bar.id = 'win'; document.body.append(bar); document.body.classList.add('own');
  const draw = () => {
    const f = full(); if (bar.dataset.full === String(f)) return; bar.dataset.full = f;
    bar.innerHTML = [['Wm', 'Minimizar', small], ['Wt', f ? 'Restaurar' : 'Maximizar', f ? back : large], ['Q', 'Cerrar', shut]].map(([say, name, draws]) => h`<button type="button" tabindex="-1" data-say="${say}" title="${name}" aria-label="${name}">${draws}</button>`.s).join('');
  };
  draw(); addEventListener('resize', draw);

  // With a dialog open, everything else is behind its veil, but the window is still a window.
  const button = e => { const b = e.target.closest && e.target.closest('#win button'); return b || (e.target.id === 'sheet' && [...bar.children].find(x => { const q = x.getBoundingClientRect(); return e.clientX >= q.left && e.clientX < q.right && e.clientY >= q.top && e.clientY < q.bottom; })); };
  const top = e => e.clientY < 40 && e.target.closest && !button(e) && !e.target.closest('button,a,input,textarea,select,label,summary,.sheet');
  const edge = e => {
    const W = innerWidth, H = innerHeight, x = e.clientX, y = e.clientY, near = 5, corner = 14;
    draw(); // moving it makes no other noise
    if (full() || (x >= near && x < W - near && y >= near && y < H - near)) return '';
    return (y < corner ? 'n' : y >= H - corner ? 's' : '') + (x < corner ? 'w' : x >= W - corner ? 'e' : '');
  };
  let hold = null;
  const mark = s => { if ((root.dataset.edge || '') !== s) { if (s) root.dataset.edge = s; else delete root.dataset.edge; } };
  addEventListener('mousedown', e => {
    hold = null; if (e.button) return;
    const s = edge(e); if (s) { e.preventDefault(); e.stopPropagation(); return tell(`resize:${s}-resize`); }
    if (top(e)) hold = [e.clientX, e.clientY];
  }, true);
  addEventListener('mousemove', e => {
    if (!(e.buttons & 1)) { hold = null; return mark(edge(e)); }
    if (hold && Math.hypot(e.clientX - hold[0], e.clientY - hold[1]) > 3) { hold = null; tell('drag'); }
  }, true);
  addEventListener('mouseup', () => { hold = null; }, true);
  document.addEventListener('mouseleave', () => mark(''));
  addEventListener('dblclick', e => { if (top(e) && !edge(e)) { e.preventDefault(); tell('Wt'); } }, true);
  addEventListener('click', e => { const b = button(e); if (b) { e.preventDefault(); e.stopPropagation(); tell(b.dataset.say); } }, true);
}
