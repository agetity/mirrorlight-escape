// Mirrorlight Escape — pure escape-room engine (no DOM, no rendering).
// One rule drives every decision: a clue is readable ONLY while the room
// lamp burns the ink colour it was written in. Wrong light = gibberish.
export const LAMP_COLORS = ['amber', 'cyan', 'violet'];
export const MODES = { normal: { label: 'NORMAL', seconds: 300 }, hard: { label: 'HARD', seconds: 180 } };
export const LOCKS = [
  { id: 'safe', label: 'LOCK 1 · SAFE', kind: 'keypad', code: '417', clueId: 'painting', gives: 'brass-key' },
  { id: 'cabinet', label: 'LOCK 2 · CABINET', kind: 'dial', code: '259', clueId: 'clock', gives: 'fuse', needs: 'brass-key' },
  { id: 'door', label: 'LOCK 3 · EXIT DOOR', kind: 'keypad', code: '714', clueId: 'mirror', needs: 'fuse' },
];
export const CLUES = [
  { id: 'painting', where: 'Painting stars', ink: 'amber', text: 'SAFE 4 · 1 · 7', hint: 'Amber ink in the painting stars.' },
  { id: 'desk-note', where: 'Desk note', ink: 'amber', text: 'SCREWDRIVER IN DRAWER', hint: 'Amber ink on the desk note.' },
  { id: 'clock', where: 'Clock face', ink: 'cyan', text: 'DIALS 2 · 5 · 9', hint: 'Cyan ink rings the clock face.' },
  { id: 'books', where: 'Book spines', ink: 'cyan', text: 'BRASS KEY TURNS CABINET', hint: 'Cyan ink on the book spines.' },
  { id: 'mirror', where: 'Mirror fog', ink: 'violet', text: 'DOOR = SAFE REVERSED 7·1·4', hint: 'Violet ink fogs the mirror.' },
  { id: 'rug', where: 'Rug pattern', ink: 'violet', text: 'FUSE POWERS THE DOOR', hint: 'Violet ink woven in the rug.' },
];
export const ITEMS = [
  { id: 'screwdriver', label: 'Screwdriver', icon: '🪛' },
  { id: 'battery', label: 'Battery +60s', icon: '🔋' },
  { id: 'brass-key', label: 'Brass key', icon: '🗝️' },
  { id: 'fuse', label: 'Fuse', icon: '⚡' },
];
export const HOTSPOTS = ['lamp', 'painting', 'clock', 'mirror', 'desk', 'vent', 'safe', 'cabinet', 'door'];
export const CONTENT = {
  locks: LOCKS.length, clues: CLUES.length, items: ITEMS.length,
  hotspots: HOTSPOTS.length, modes: Object.keys(MODES).length,
  lampColors: LAMP_COLORS.length, timerSeconds: MODES.normal.seconds, endings: 2,
};
export const TITLE_PITCH = 'Mirrorlight Escape: clues readable only under matching lamp color — 3 locks, 6 clues, 4 items, 9 hotspots, 2 modes, 300s timer, 2 endings';

export function createGame(mode = 'normal') {
  return {
    phase: 'title', mode, lamp: 'amber', focus: 'safe',
    secondsLeft: MODES[mode].seconds, elapsed: 0, strikes: 0, hintsUsed: 0,
    inventory: [], opened: [], seenClues: [], dials: [0, 0, 0], entry: '',
    drawerOpen: false, ventOpen: false, fuseIn: false, batteryUsed: false,
    message: 'Click START, then switch the lamp: ink only reads in its own colour.',
    log: [], lastActionAt: 0, score: 0, ending: null,
  };
}
export const has = (s, id) => s.inventory.includes(id);
export const isOpen = (s, id) => s.opened.includes(id);
export const clueReadable = (s, clue) => s.lamp === clue.ink;
export function readableClues(s) { return CLUES.filter((c) => clueReadable(s, c)); }
export function gibberish(clue) { return clue.text.replace(/[A-Z0-9]/g, (ch, i) => '§◇✕△○'[ (ch.charCodeAt(0) + i) % 5 ]); }

function say(s, msg) { s.message = msg; s.log.push(msg); if (s.log.length > 6) s.log.shift(); }
function give(s, id) { if (!has(s, id)) s.inventory.push(id); }
function finish(s, ending) {
  s.phase = 'result'; s.ending = ending;
  s.score = ending === 'escaped'
    ? Math.max(100, 1000 + s.secondsLeft * 4 - s.strikes * 150 - s.hintsUsed * 100 + (s.mode === 'hard' ? 500 : 0))
    : s.opened.length * 150 + s.seenClues.length * 25;
  say(s, ending === 'escaped' ? 'The door sighs open. You are out.' : ending === 'alarm' ? 'Third wrong code — the alarm seals the room.' : 'The lamp dies. The room keeps you.');
}
function wrongCode(s, what) {
  s.strikes++; s.entry = '';
  if (s.strikes >= 3) finish(s, 'alarm');
  else say(s, `Wrong ${what}. Alarm strike ${s.strikes}/3 — re-read the clue in its ink colour.`);
}
function openLock(s, lock) {
  s.opened.push(lock.id); s.entry = '';
  if (lock.gives) { give(s, lock.gives); say(s, `${lock.label} opens — you take the ${ITEMS.find((i) => i.id === lock.gives).label}.`); }
  if (lock.id === 'door') finish(s, 'escaped');
}

// act(state, action) — every player verb; returns the same mutated state.
export function act(s, a) {
  if (a.type === 'start') { const m = a.mode || s.mode; Object.assign(s, createGame(m)); s.phase = 'play'; say(s, 'Locked in. Switch the lamp (L / click it): clues read only in matching ink.'); return s; }
  if (a.type === 'restart') { const m = s.mode; Object.assign(s, createGame(m)); s.phase = 'play'; say(s, 'Again. Amber, cyan, violet — match the ink.'); return s; }
  if (s.phase !== 'play') return s;
  s.lastActionAt = s.elapsed;
  if (a.type === 'tick') {
    s.elapsed += a.dt; s.secondsLeft = Math.max(0, s.secondsLeft - a.dt);
    if (s.secondsLeft <= 0) finish(s, 'time');
    return s;
  }
  if (a.type === 'lamp') {
    s.lamp = a.color && LAMP_COLORS.includes(a.color) ? a.color : LAMP_COLORS[(LAMP_COLORS.indexOf(s.lamp) + 1) % 3];
    const now = readableClues(s).map((c) => c.where).join(' + ');
    say(s, `${s.lamp.toUpperCase()} light — now readable: ${now}. Other ink turns to gibberish.`);
    return s;
  }
  if (a.type === 'focus') { if (HOTSPOTS.includes(a.id)) s.focus = a.id; return s; }
  if (a.type === 'hint') {
    s.hintsUsed++;
    const next = LOCKS.find((l) => !isOpen(s, l.id));
    const clue = next && CLUES.find((c) => c.id === next.clueId);
    say(s, clue ? `Hint: ${clue.hint} Burn ${clue.ink.toUpperCase()} light, then read ${clue.where}.` : 'Hint: the door is already open.');
    return s;
  }
  if (a.type === 'use-battery') {
    if (has(s, 'battery') && !s.batteryUsed) { s.batteryUsed = true; s.secondsLeft += 60; s.inventory = s.inventory.filter((i) => i !== 'battery'); say(s, 'Battery slotted into the lamp: +60 seconds.'); }
    return s;
  }
  if (a.type === 'hotspot') return hotspot(s, a.id);
  if (a.type === 'digit') return digit(s, String(a.digit));
  if (a.type === 'clear') { s.entry = ''; return s; }
  if (a.type === 'dial') {
    s.focus = 'cabinet';
    s.dials[a.index] = (s.dials[a.index] + (a.delta || 1) + 10) % 10;
    say(s, `Cabinet dials: ${s.dials.join(' · ')} — press ENTER / click TRY to test them.`);
    return s;
  }
  if (a.type === 'submit') return submit(s);
  return s;
}

function hotspot(s, id) {
  s.focus = id;
  const clue = CLUES.find((c) => c.id === id);
  if (clue) {
    if (clueReadable(s, clue)) { if (!s.seenClues.includes(id)) s.seenClues.push(id); say(s, `${clue.where} (${clue.ink} ink, readable): “${clue.text}”`); }
    else say(s, `${clue.where}: gibberish under ${s.lamp} light — this ink wants another colour.`);
    return s;
  }
  if (id === 'lamp') return act(s, { type: 'lamp' });
  if (id === 'desk') {
    if (!s.drawerOpen) { s.drawerOpen = true; give(s, 'screwdriver'); say(s, 'Drawer slides open — Screwdriver taken. The note wants amber light.'); }
    else say(s, 'Empty drawer. The note on the desk is written in amber ink.');
    return s;
  }
  if (id === 'vent') {
    if (s.ventOpen) say(s, 'Open vent, nothing left inside.');
    else if (has(s, 'screwdriver')) { s.ventOpen = true; give(s, 'battery'); say(s, 'Screwdriver turns four screws — Battery +60s inside the vent (press B to use).'); }
    else say(s, 'Vent screwed shut. Something in the desk could turn these screws.');
    return s;
  }
  if (id === 'safe') say(s, isOpen(s, 'safe') ? 'Safe open and empty.' : 'LOCK 1 · SAFE keypad. Its code hides in plain sight — in amber ink.');
  if (id === 'cabinet') say(s, isOpen(s, 'cabinet') ? 'Cabinet open and empty.' : has(s, 'brass-key') ? 'LOCK 2 · CABINET dials. Brass key fits; cyan ink knows the numbers.' : 'LOCK 2 · CABINET: dial cover locked — it wants a brass key first.');
  if (id === 'door') {
    if (has(s, 'fuse') && !s.fuseIn) { s.fuseIn = true; say(s, 'Fuse seated — the door keypad wakes. Violet ink on the mirror knows its code.'); }
    else say(s, s.fuseIn ? 'LOCK 3 · EXIT DOOR keypad is live. Mirror-fog code, violet ink.' : 'LOCK 3 · EXIT DOOR: keypad dead. It needs power — a fuse.');
  }
  return s;
}

function digit(s, d) {
  const target = s.focus === 'door' ? 'door' : 'safe';
  s.focus = target;
  if (isOpen(s, target)) { say(s, 'That lock is already open.'); return s; }
  if (target === 'door' && !s.fuseIn) { say(s, 'Door keypad is dead — seat the fuse first (click the door).'); return s; }
  if (s.entry.length < 3) s.entry += d;
  say(s, `${target === 'safe' ? 'Safe' : 'Door'} keypad: ${s.entry.padEnd(3, '·')} — ENTER to test, ⌫ to clear.`);
  if (s.entry.length === 3) submit(s);
  return s;
}

function submit(s) {
  if (s.focus === 'cabinet') {
    if (isOpen(s, 'cabinet')) return s;
    if (!has(s, 'brass-key')) { say(s, 'Dial cover locked — brass key first (LOCK 1).'); return s; }
    if (s.dials.join('') === LOCKS[1].code) openLock(s, LOCKS[1]); else wrongCode(s, 'dial combination');
    return s;
  }
  const lock = LOCKS.find((l) => l.id === (s.focus === 'door' ? 'door' : 'safe'));
  if (isOpen(s, lock.id) || s.entry.length < 3) { if (s.entry.length < 3) say(s, 'Keypad needs 3 digits.'); return s; }
  if (lock.id === 'door' && !s.fuseIn) { say(s, 'Door keypad is dead — seat the fuse first.'); return s; }
  if (s.entry === lock.code) openLock(s, lock); else wrongCode(s, 'code');
  return s;
}
export function stallHintReady(s) { return s.phase === 'play' && s.elapsed - s.lastActionAt >= 45; }
