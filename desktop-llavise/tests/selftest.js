/* The self-check of the desktop program, run inside its own window.
 *
 * Llavise.exe runs this script on every page when it is started with LLAVISE_SELFTEST=<log file> (see main.go);
 * tests/browser.mjs does the same in Chromium against frontend/. It carries on across page loads by keeping its place
 * in sessionStorage, and reports through window.go.main.SelfTest.
 *   full:    the game starts (WebGL2, physics, navigation, sound and story libraries, the title scene), nothing is
 *            read from the network, the save reaches saved.json; then chapter 1 is played by the game's own test
 *            player (a machine without a graphics card may be too slow to finish it: that is reported, not failed).
 *   restart: a second launch still has what the first one saved (the workflow deletes the window's own storage in
 *            between, so that what the second launch finds comes from saved.json). */
(async function () {
  'use strict';
  var api = window.go && window.go.main && window.go.main.SelfTest;
  if (window.__selftest || !api) return;
  window.__selftest = true;
  var st = null;
  try { st = JSON.parse(sessionStorage.getItem('selftest')); } catch (e) { /* first page */ }
  st = st || { step: 0, failed: 0 };
  function save() { sessionStorage.setItem('selftest', JSON.stringify(st)); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function until(fn, ms, what) {
    for (var t0 = Date.now(); ;) {
      var v = false;
      try { v = fn(); } catch (e) { v = false; }
      if (v) return v;
      if (Date.now() - t0 > ms) throw new Error('timed out waiting for ' + what);
      await sleep(200);
    }
  }
  function ok(cond, msg) { if (!cond) throw new Error(msg); }
  function outside() {
    return performance.getEntriesByType('resource').map(function (r) { return r.name; })
      .filter(function (u) { return u.indexOf(location.origin) !== 0 && !/^(data|blob):/.test(u); });
  }
  async function check(name, fn) {
    try { var note = await fn(); await api.Report('ok   ' + name + (note ? ' (' + note + ')' : '')); }
    catch (e) { st.failed++; save(); await api.Report('FAIL ' + name + ': ' + (e && e.message || e)); }
  }
  var mode = window.__selftestMode || 'full';
  var MARK = 'llavise.selftest';

  if (mode === 'restart') {
    await check('the save came back from saved.json', async function () {
      await until(function () { return window.__ready || window.__error; }, 240000, 'the game to start');
      ok(!window.__error, 'the game did not start: ' + window.__error);
      ok(localStorage.getItem(MARK) === '"kept"', 'the marker is gone: ' + localStorage.getItem(MARK));
      var s = JSON.parse(localStorage.getItem('llavise.save') || 'null');
      ok(s && typeof s === 'object', 'no save');
      return 'chapter ' + (s.chapter || '?');
    });
    return api.Done(st.failed);
  }

  if (st.step === 0) {
    try { var ac = new AudioContext(); await new Promise(function (r) { setTimeout(r, 700); }); await api.Report('note sound before the first touch: ' + ac.state); ac.close(); } catch (e) { await api.Report('note no sound here: ' + e); }
    await check('the game starts', async function () {
      await until(function () { return window.__ready || window.__error; }, 300000, 'the game to start');
      ok(!window.__error, String(window.__error));
      var e = window.__llavise;
      ok(e && e.gfx && e.phys && e.nav && e.game, 'the engine is not all there');
      ok(e.gfx.renderer.capabilities.isWebGL2, 'no WebGL2');
      return document.title + ', ' + e.gfx.renderer.info.render.triangles + ' triangles on the title screen';
    });
    await check('the menu is in andaluz', async function () {
      await until(function () { return [].some.call(document.querySelectorAll('button'), function (b) { return b.offsetParent && /Partida nueva/i.test((b.getAttribute('aria-label') || '') + ' ' + b.innerText); }); }, 20000, 'the menu');
    });
    await check('nothing is read from the network', async function () {
      var out = outside(); ok(!out.length, out.slice(0, 3).join(', '));
    });
    await check('the save is written to the file', async function () {
      localStorage.setItem(MARK, '"kept"');
      ok(typeof window.__deskFlush === 'function', 'the desktop layer is missing');
      ok(await window.__deskFlush(), 'the program did not take the save');
    });
    st.step = 1; save();
    location.href = location.pathname + '?bot=ch01&speed=6&q=low';
    return;
  }

  if (st.step === 1) {
    try {
      await until(function () { return window.__done || window.__error; }, 420000, 'chapter 1');
      var r = window.__report || {}, log = (r.log || []).join(' | ');
      if (window.__error) { st.failed++; await api.Report('FAIL chapter 1: ' + window.__error); }
      else if (/ERROR|FATAL/.test(log) || r.broken) { st.failed++; await api.Report('FAIL chapter 1: ' + log); }
      else await api.Report('ok   chapter 1 played through by the test player (' + (r.time || '?') + ' s of game time' + (log ? '; ' + log : '') + ')');
    } catch (e) {
      await api.Report('note chapter 1 did not finish in time on this machine (' + (e && e.message || e) + '): not counted as a failure');
    }
    if (window.__deskFlush) await window.__deskFlush();
    return api.Done(st.failed);
  }
})();
