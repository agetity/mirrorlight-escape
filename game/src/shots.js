// Deterministic screenshot scenes, built by really playing the engine.
import { act, createGame } from './engine.js';

function play(actions, secondsLeft) {
  const s = createGame(); act(s, { type: 'start' });
  for (const a of actions) act(s, a);
  if (secondsLeft != null && s.phase === 'play') { s.secondsLeft = secondsLeft; s.elapsed = 300 - secondsLeft; s.lastActionAt = s.elapsed; }
  return s;
}
const WIN_PATH = [
  { type: 'hotspot', id: 'desk' }, { type: 'hotspot', id: 'vent' }, { type: 'hotspot', id: 'painting' },
  { type: 'digit', digit: '4' }, { type: 'digit', digit: '1' }, { type: 'digit', digit: '7' },
  { type: 'lamp', color: 'cyan' }, { type: 'hotspot', id: 'clock' },
  { type: 'dial', index: 0 }, { type: 'dial', index: 0 },
  { type: 'dial', index: 1 }, { type: 'dial', index: 1 }, { type: 'dial', index: 1 }, { type: 'dial', index: 1 }, { type: 'dial', index: 1 },
  { type: 'dial', index: 2 }, { type: 'dial', index: 2 }, { type: 'dial', index: 2 }, { type: 'dial', index: 2 },
  { type: 'dial', index: 2 }, { type: 'dial', index: 2 }, { type: 'dial', index: 2 }, { type: 'dial', index: 2 }, { type: 'dial', index: 2 },
  { type: 'submit' },
  { type: 'lamp', color: 'violet' }, { type: 'hotspot', id: 'mirror' }, { type: 'hotspot', id: 'door' },
];
export function shotState(name) {
  if (name === 'title') return createGame();
  if (name === 'cover') // mid-run: safe open, brass key in inventory, amber clue readable, keypad live
    return play(WIN_PATH.slice(0, 6).concat([{ type: 'lamp', color: 'amber' }, { type: 'focus', id: 'cabinet' }]), 222);
  if (name === 'keypad') // cyan light: clock clue readable, dials at 2-5-·, cabinet focused
    return play(WIN_PATH.slice(0, 17), 164);
  if (name === 'result') {
    const s = play(WIN_PATH.concat([
      { type: 'digit', digit: '7' }, { type: 'digit', digit: '1' }, { type: 'digit', digit: '4' },
    ]));
    s.secondsLeft = 118; return s;
  }
  return play([], 300);
}
