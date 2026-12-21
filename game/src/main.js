// Input + game loop: mouse hotspots/buttons, full keyboard play, timer.
import { act, createGame, stallHintReady, HOTSPOTS } from './engine.js';
import { draw, BUTTONS, HOTSPOT_RECTS, W, H } from './render.js';
import { shotState } from './shots.js';
import { beep } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
let state = params.has('shot') ? shotState(params.get('shot')) : createGame();
let last = performance.now();

function render() { draw(ctx, state, { stallHint: stallHintReady(state) }); status.textContent = state.message; }
function doAct(a) { const before = state.message; act(state, a); if (state.message !== before) beep(state.phase === 'result' ? (state.ending === 'escaped' ? 880 : 180) : 520); render(); }
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (state.phase === 'play' && !params.has('shot')) { act(state, { type: 'tick', dt }); render(); }
  requestAnimationFrame(frame);
}
canvas.addEventListener('pointerdown', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  if (state.phase !== 'play') { doAct({ type: state.phase === 'title' ? 'start' : 'restart' }); return; }
  for (const b of BUTTONS) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
    if (b.id.startsWith('lamp-')) doAct({ type: 'lamp', color: b.id.slice(5) });
    else if (b.id.startsWith('digit-')) doAct({ type: 'digit', digit: b.id.slice(6) });
    else if (b.id.startsWith('dial-')) doAct({ type: 'dial', index: +b.id.slice(5) });
    else if (b.id === 'hint') doAct({ type: 'hint' });
    else if (b.id === 'battery') doAct({ type: 'use-battery' });
    else doAct({ type: b.id });
    return;
  }
  for (const [id, [hx, hy, hw, hh]] of Object.entries(HOTSPOT_RECTS))
    if (x >= hx && x <= hx + hw && y >= hy && y <= hy + hh) { doAct({ type: 'hotspot', id }); return; }
});
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (state.phase === 'title') { if (k === 'h') { state.mode = 'hard'; doAct({ type: 'start', mode: 'hard' }); } else if (k === 'enter' || k === ' ') doAct({ type: 'start' }); return; }
  if (state.phase === 'result') { if (k === 'enter' || k === ' ') doAct({ type: 'restart' }); return; }
  if (k >= '0' && k <= '9') doAct({ type: 'digit', digit: k });
  else if (k === 'l') doAct({ type: 'lamp' });
  else if (k === 'h') doAct({ type: 'hint' });
  else if (k === 'b') doAct({ type: 'use-battery' });
  else if (k === 'q' || k === 'w' || k === 'e') doAct({ type: 'dial', index: 'qwe'.indexOf(k), delta: e.shiftKey ? -1 : 1 });
  else if (k === 'backspace') doAct({ type: 'clear' });
  else if (k === 'enter') doAct({ type: 'submit' });
  else if (k === 'tab') { e.preventDefault(); const i = HOTSPOTS.indexOf(state.focus); doAct({ type: 'focus', id: HOTSPOTS[(i + (e.shiftKey ? HOTSPOTS.length - 1 : 1)) % HOTSPOTS.length] }); }
  else if (k === ' ') { e.preventDefault(); doAct({ type: 'hotspot', id: state.focus }); }
});
render();
requestAnimationFrame(frame);
