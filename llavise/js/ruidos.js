// The noises of the game are worked out by arithmetic (js/audio.js). Here that is done to one side, in a worker, so that no picture waits for it: on a phone some of them take half a second.
import { fabrica } from './audio.js';
let sr = 48000, todo = [];
const turn = () => { const n = todo.shift(); if (!n) return; let list = null; try { list = fabrica(n, sr); } catch (e) { list = null; } postMessage({ n, list }, list ? list.map(a => a.buffer) : []); setTimeout(turn, 0); };
onmessage = ({ data: d }) => { if (d.sr) sr = d.sr; const idle = !todo.length; if (d.first) { todo = todo.filter(x => x !== d.first); todo.unshift(d.first); } if (d.all) todo.push(...d.all); if (idle) turn(); };
