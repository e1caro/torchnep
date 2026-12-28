// Only in the app for Android (../android-llavise), which loads this before the game: the margins of the screen, the back button and the new versions.
// The other half is LlaviseFono, in MainActivity.java. Everything the player reads is andaluz.
(function () {
  'use strict';
  var N = window.LlaviseFono, late = 0, hay = null, asked = false, bar = null; if (!N) return;
  var ui = function () { return window.__llavise && window.__llavise.ui; }, sides = ['--sat', '--sar', '--sab', '--sal'];
  var onTitle = function () { var u = ui(), top = u && u.stack && u.stack[u.stack.length - 1]; return !!(top && document.querySelector('.title-scr') && u.stack.length === 1); };
  function text() { return (hay.novedades ? hay.novedades + '\n\n' : '') + 'Hay que bajar ' + hay.mb + ' MB' + (hay.datos ? ', y ahora mismo estás tirando de los datos, no de wifi.' : '.') + ' La partida no se pierde.'; }
  async function ask() {
    var u = ui(); if (!u || !hay) return;
    if (!(await u._confirm('Hay una versión nueva: ' + hay.nombre, text(), 'Bajarla ahora', 'Luego'))) return;
    var p = u._panel('Bajando la ' + hay.nombre), t = document.createElement('p'), b = document.createElement('div'), i = document.createElement('i'); t.className = 'p-text'; t.textContent = 'Esto tarda un ratito. Cuando termine, el juego arranca solo.';
    t.style.marginTop = '14px'; b.style.cssText = 'height:14px;margin:18px 0 8px;border-radius:7px;background:#0006;overflow:hidden'; i.style.cssText = 'display:block;height:100%;width:2%;background:#d99a35;transition:width .3s'; b.append(i); p.b.append(t, b); bar = { i: i, s: u._push(p, { back: function () {} }) }; N.baja();
  }
  window.__fono = {
    get hay() { return !!hay; },
    bordes: function (m) { sides.forEach(function (s, k) { document.documentElement.style.setProperty(s, (m[k] || 0) + 'px'); }); dispatchEvent(new Event('resize')); },
    nueva: function (n) {   // the answer often comes before the title is up: it waits for it, and offers the version once
      hay = n; if (asked || onTitle()) { asked = false; return ask(); }
      if (!late) late = setInterval(function () { if (!onTitle()) return; clearInterval(late); ask(); }, 700);
    },
    nada: function (ok) { asked = false; var u = ui(); if (u) u._confirm(ok ? 'Estás al día' : 'No hay manera', ok ? 'Tienes la última versión, la ' + N.version() + '.' : 'No he podío mirar si hay versión nueva. Prueba cuando tengas conexión.', 'Vale', null); },
    va: function (k) { if (bar) bar.i.style.width = Math.max(2, k) + '%'; },
    falla: function () { var u = ui(); if (bar && u) u._pop(bar.s); bar = null; if (u) u._confirm('Se ha cortao', 'La versión nueva no ha terminao de bajar. Lo que ya está bajao se queda: la próxima vez sigue por ahí.', 'Vale', null); },
    mira: function () { if (hay) ask(); else { asked = true; N.mira(true); } },   // from the menu
    atras: function () { var u = ui(); if (!u || onTitle()) return false; if (u.stack.length) u._back(); else if (u.playing) u.openPause(); return true; }
  };
  if (window.__bordes && window.__bordes.length) window.__fono.bordes(window.__bordes);
  var wait = setInterval(function () { if (window.__error) return clearInterval(wait); if (!window.__ready) return; clearInterval(wait); N.arrancao(); N.mira(false); }, 500);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && window.__ready) N.mira(false); });
})();
