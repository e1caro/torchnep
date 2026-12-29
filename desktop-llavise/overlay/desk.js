/* The desktop layer of Llavisé, loaded before the game (after store.js).
 *
 * 1. The save is kept twice: in the window's own storage, where the game writes it (keys that start with
 *    "llavise."), and in %APPDATA%\Llavise\saved.json, written by the program a moment after every change
 *    (main.go, Desk.SaveStore). Each time the program starts, this script puts the file's copy back before the game
 *    reads anything, so a save survives even if the window's storage is lost.
 *      window.__deskRun    a new value each time the program starts ('' in a browser)
 *      window.__deskStore  { app: 'Llavise', keys: { key: text } }, or null when there is no file
 * 2. F11 or Alt+Enter: full screen, and back.
 * 3. window.__desktop = { quit() } so the game's menu can offer "Salir al escritorio". */
(function () {
  'use strict';
  var PREFIX = 'llavise.', ls;
  try { ls = window.localStorage; if (!ls) return; } catch (e) { return; }
  var kept = window.__deskStore, run = window.__deskRun || '', first = false;
  try {
    first = !!run && sessionStorage.getItem('desk.run') !== run;
    if (first) sessionStorage.setItem('desk.run', run);
  } catch (e) { first = !!run; }
  if (first && kept && kept.keys && typeof kept.keys === 'object') {
    Object.keys(kept.keys).forEach(function (k) {
      var v = kept.keys[k];
      if (k.indexOf(PREFIX) !== 0 || typeof v !== 'string') return;
      try { if (ls.getItem(k) !== v) ls.setItem(k, v); } catch (e) { /* storage full */ }
    });
  }

  function host() { var d = window.go && window.go.main && window.go.main.Desk; return d && d.SaveStore ? d : null; }
  function snapshot() {
    var keys = {};
    for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (k && k.indexOf(PREFIX) === 0) keys[k] = ls.getItem(k); }
    return JSON.stringify({ app: 'Llavise', keys: keys });
  }
  var timer = 0, sent = '', waits = 0;
  // Sends the save as it stands now. Answers once the program has written it (at once where there is no program).
  function flush() {
    clearTimeout(timer); timer = 0;
    if (!run) return Promise.resolve(false);                  // a browser: no program to keep a file
    var h = host();
    if (!h) {                                                 // the page is still connecting to the program
      if (++waits < 40) timer = setTimeout(flush, 250);
      return Promise.resolve(false);
    }
    var text = snapshot();
    if (text === sent) return Promise.resolve(true);
    sent = text;
    return Promise.resolve(h.SaveStore(text)).then(function () { return true; }, function () { sent = ''; return false; });
  }
  function soon() { if (!timer) timer = setTimeout(flush, 400); }
  var proto = window.Storage && Storage.prototype;
  if (proto && run) {
    var set = proto.setItem, del = proto.removeItem, clear = proto.clear;
    proto.setItem = function (k, v) { set.call(this, k, v); if (this === ls && String(k).indexOf(PREFIX) === 0) soon(); };
    proto.removeItem = function (k) { del.call(this, k); if (this === ls && String(k).indexOf(PREFIX) === 0) soon(); };
    proto.clear = function () { clear.call(this); if (this === ls) soon(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
  }
  window.__deskFlush = flush;

  // full: whether the window takes the whole screen, kept here so that the switch in the options can be read at once.
  var full = false;
  function look() { var rt = window.runtime; if (rt && rt.WindowIsFullscreen) Promise.resolve(rt.WindowIsFullscreen()).then(function (on) { full = !!on; }, function () {}); }
  function fullscreen(want) {
    var rt = window.runtime, on = typeof want === 'boolean' ? want : null;
    if (rt && rt.WindowIsFullscreen) {
      if (on !== null) full = on;
      Promise.resolve(rt.WindowIsFullscreen()).then(function (now) { if (on === null) on = !now; full = on; if (on === !!now) return; if (on) rt.WindowFullscreen(); else rt.WindowUnfullscreen(); });
    } else if (document.fullscreenElement) { document.exitFullscreen(); } else {
      try { var p = document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* not allowed here */ }
    }
  }
  look(); window.addEventListener('load', look); window.addEventListener('resize', look);
  window.addEventListener('keydown', function (e) {
    if (e.key === 'F11' || (e.key === 'Enter' && e.altKey)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) fullscreen(); }
  }, true);

  window.__desktop = {
    fullscreen: fullscreen,
    isFull: function () { return full || !!document.fullscreenElement; },
    quit: function () { flush().then(function () { var d = window.go && window.go.main && window.go.main.Desk; if (d && d.Quit) d.Quit(); }); },
  };
})();
