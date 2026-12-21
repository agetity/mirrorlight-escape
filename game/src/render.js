// Canvas rendering: one room in a single frame, locks/clues/keypad/inventory
// all visible at once. Lamp colour tints the whole room; only matching ink reads.
import { CLUES, ITEMS, LOCKS, LAMP_COLORS, clueReadable, gibberish, has, isOpen } from './engine.js';

export const W = 1280, H = 720;
export const LAMP_HEX = { amber: '#ffb340', cyan: '#37d5e8', violet: '#b78cff' };
export const HOTSPOT_RECTS = {
  lamp: [420, 76, 90, 92], painting: [52, 120, 210, 168], clock: [300, 108, 118, 118],
  mirror: [700, 112, 128, 196], desk: [52, 430, 230, 128], vent: [318, 252, 104, 74],
  safe: [452, 372, 168, 168], cabinet: [452, 150, 176, 196], door: [712, 330, 150, 238],
};
export const BUTTONS = [
  ...LAMP_COLORS.map((c, i) => ({ id: 'lamp-' + c, x: 916 + i * 112, y: 150, w: 104, h: 44, label: c.toUpperCase() })),
  ...'123456789'.split('').map((d, i) => ({ id: 'digit-' + d, x: 916 + (i % 3) * 72, y: 252 + Math.floor(i / 3) * 52, w: 64, h: 44, label: d })),
  { id: 'digit-0', x: 988, y: 408, w: 64, h: 44, label: '0' },
  { id: 'clear', x: 916, y: 408, w: 64, h: 44, label: '⌫' },
  { id: 'submit', x: 1060, y: 408, w: 64, h: 44, label: '⏎' },
  ...[0, 1, 2].map((i) => ({ id: 'dial-' + i, x: 1148, y: 252 + i * 66, w: 92, h: 56, label: 'DIAL ' + (i + 1) })),
  { id: 'hint', x: 1148, y: 462, w: 92, h: 40, label: 'HINT' },
  { id: 'battery', x: 916, y: 462, w: 104, h: 40, label: 'USE 🔋' },
];
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
function box(c, x, y, w, h, fill, stroke, lw = 2) { rr(c, x, y, w, h, 10); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
function text(c, t, x, y, size, color, align = 'left', weight = 700) {
  c.font = `${weight} ${size}px system-ui, sans-serif`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(t, x, y);
}
const clue = (id) => CLUES.find((x) => x.id === id);
function inkText(c, s, id, x, y, size) {
  const cl = clue(id), ok = clueReadable(s, cl);
  const shown = ok ? cl.text : gibberish(cl).slice(0, 15);
  if (id === 'mirror' && ok) { text(c, 'DOOR = SAFE', x, y - 16, size, LAMP_HEX[cl.ink], 'center', 800); text(c, 'REVERSED 7·1·4', x, y + 8, size, LAMP_HEX[cl.ink], 'center', 800); }
  else text(c, shown, x, y, size, ok ? LAMP_HEX[cl.ink] : '#5d6474', 'center', 800);
  text(c, ok ? `✓ ${cl.ink} ink readable` : `${cl.ink} ink — wrong light`, x, y + size * 1.35, 13, ok ? '#9fe8a9' : '#8a91a3', 'center', 600);
}
function lockTag(c, s, id, x, y) {
  const lock = LOCKS.find((l) => l.id === id), open = isOpen(s, id);
  box(c, x - 86, y - 16, 172, 32, open ? '#173d24' : '#3d1720', open ? '#3fae5f' : '#e05260');
  text(c, `${open ? '🔓' : '🔒'} ${lock.label}${open ? ' OPEN' : ''}`, x, y + 1, 15, open ? '#9fe8a9' : '#ffb3ba', 'center', 800);
}

export function draw(c, s, ui = {}) {
  const lamp = LAMP_HEX[s.lamp];
  c.fillStyle = '#10121c'; c.fillRect(0, 0, W, H);
  // HUD
  box(c, 16, 10, 1248, 54, '#1a1e2e', '#343b57');
  text(c, '🪞 MIRRORLIGHT ESCAPE', 34, 38, 26, '#f2f4ff');
  const mm = String(Math.floor(s.secondsLeft / 60)).padStart(2, '0'), ss = String(Math.floor(s.secondsLeft % 60)).padStart(2, '0');
  text(c, `⏱ ${mm}:${ss}`, 470, 38, 30, s.secondsLeft < 60 ? '#ff7070' : '#ffe08a', 'center', 800);
  text(c, `🔒 LOCKS ${s.opened.length}/3`, 660, 38, 22, '#cfe3ff', 'center', 800);
  text(c, `⚠ STRIKES ${s.strikes}/3`, 830, 38, 22, s.strikes ? '#ff9a9a' : '#9aa3ba', 'center', 800);
  text(c, `${s.mode.toUpperCase()} · LAMP ${s.lamp.toUpperCase()}`, 1246, 38, 20, lamp, 'right', 800);

  // ---- the one room ----
  const g = c.createLinearGradient(0, 76, 0, 596);
  g.addColorStop(0, '#2b3048'); g.addColorStop(0.72, '#23273c'); g.addColorStop(0.73, '#3a2f28'); g.addColorStop(1, '#241c17');
  box(c, 24, 76, 860, 520, '#23273c', '#454e73', 3); c.save(); rr(c, 24, 76, 860, 520, 10); c.clip();
  c.fillStyle = g; c.fillRect(24, 76, 860, 520);
  c.strokeStyle = 'rgba(255,255,255,.06)'; for (let x = 84; x < 884; x += 60) { c.beginPath(); c.moveTo(x, 76); c.lineTo(x - 30, 596); c.stroke(); }
  // rug (violet clue)
  c.fillStyle = '#3d2b4d'; c.beginPath(); c.moveTo(300, 596); c.lineTo(380, 520); c.lineTo(660, 520); c.lineTo(760, 596); c.closePath(); c.fill();
  c.strokeStyle = '#7a5aa0'; c.stroke();
  inkText(c, s, 'rug', 405, 572, 15);
  // painting + amber clue in plain sight
  box(c, 52, 120, 210, 168, '#17203a', '#c9a24d', 6);
  c.fillStyle = '#f5d76e'; [[90, 160], [140, 140], [190, 175], [225, 150], [115, 205]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); });
  c.fillStyle = '#31456e'; c.beginPath(); c.moveTo(58, 282); c.lineTo(140, 205); c.lineTo(205, 255); c.lineTo(256, 282); c.closePath(); c.fill();
  text(c, '🖼 PAINTING · plain-sight clue', 157, 306, 14, '#e8d9ae', 'center', 800);
  inkText(c, s, 'painting', 157, 248, 24);
  // clock + cyan clue
  c.fillStyle = '#e9edf7'; c.beginPath(); c.arc(359, 167, 56, 0, 7); c.fill(); c.strokeStyle = '#8a6d2f'; c.lineWidth = 6; c.stroke();
  c.strokeStyle = '#222'; c.lineWidth = 5; c.beginPath(); c.moveTo(359, 167); c.lineTo(359, 128); c.moveTo(359, 167); c.lineTo(388, 182); c.stroke();
  text(c, '🕐 CLOCK', 359, 238, 15, '#dfe6ff', 'center', 800); inkText(c, s, 'clock', 359, 262, 20);
  // books hint (cyan) small shelf
  box(c, 52, 330, 210, 66, '#2e2118', '#6b4c2a');
  ['#a33', '#37a', '#3a5', '#aa3', '#73a'].forEach((col, i) => { c.fillStyle = col; c.fillRect(66 + i * 38, 340, 30, 46); });
  inkText(c, s, 'books', 157, 414, 14);
  // vent
  box(c, 318, 292, 104, 66, s.ventOpen ? '#14161f' : '#39405a', '#78819e');
  c.strokeStyle = '#aab3cc'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(328, 306 + i * 13); c.lineTo(412, 306 + i * 13); c.stroke(); }
  text(c, s.ventOpen ? 'VENT OPEN' : 'VENT 🔩', 370, 374, 14, '#c8d0e8', 'center', 800);
  // cabinet (lock 2) with dials drawn on it
  box(c, 452, 150, 176, 196, '#4a3421', isOpen(s, 'cabinet') ? '#3fae5f' : '#8a6a42', 4);
  box(c, 466, 164, 148, 118, '#382716', '#6b4c2a');
  s.dials.forEach((d, i) => {
    c.fillStyle = '#171a26'; c.beginPath(); c.arc(498 + i * 46, 222, 21, 0, 7); c.fill(); c.strokeStyle = LAMP_HEX.cyan; c.lineWidth = 3; c.stroke();
    text(c, String(d), 498 + i * 46, 223, 26, '#bff3fb', 'center', 800);
  });
  text(c, 'DIALS — click / Q W E', 540, 262, 14, '#e8d9ae', 'center', 700);
  lockTag(c, s, 'cabinet', 540, 318);
  // mirror + violet clue
  box(c, 700, 112, 128, 196, '#b9c9dd', '#c9a24d', 6);
  const mg = c.createLinearGradient(700, 112, 828, 308); mg.addColorStop(0, 'rgba(255,255,255,.75)'); mg.addColorStop(0.5, 'rgba(150,170,200,.35)'); mg.addColorStop(1, 'rgba(90,110,150,.6)');
  c.fillStyle = mg; c.fillRect(706, 118, 116, 184);
  text(c, '🪞 MIRROR', 764, 326, 15, '#e8d9ae', 'center', 800); inkText(c, s, 'mirror', 764, 205, 16);
  // desk + drawer + note
  box(c, 52, 452, 230, 106, '#4a3421', '#8a6a42', 3); box(c, 66, 478, 202, 58, s.drawerOpen ? '#241708' : '#5d422a', '#8a6a42');
  text(c, s.drawerOpen ? 'DRAWER OPEN' : 'DESK — click drawer', 167, 466, 15, '#f0dcb2', 'center', 800);
  inkText(c, s, 'desk-note', 167, 507, 15);
  // safe (lock 1) with mini keypad dots
  box(c, 452, 392, 168, 150, '#2c3247', isOpen(s, 'safe') ? '#3fae5f' : '#78819e', 4);
  c.fillStyle = '#171a26'; c.beginPath(); c.arc(500, 462, 30, 0, 7); c.fill(); c.strokeStyle = '#aab3cc'; c.lineWidth = 4; c.stroke();
  text(c, isOpen(s, 'safe') ? 'OPEN' : '●', 500, 463, 15, '#9fe8a9', 'center', 800);
  box(c, 546, 420, 60, 30, '#0d2018', '#3fae5f'); text(c, (s.focus === 'safe' ? s.entry : '').padEnd(3, '·'), 576, 436, 20, '#7dff9a', 'center', 800);
  '123456789'.split('').forEach((d, i) => text(c, d, 556 + (i % 3) * 20, 468 + Math.floor(i / 3) * 22, 15, '#dfe6ff', 'center', 700));
  lockTag(c, s, 'safe', 536, 560);
  // exit door (lock 3)
  box(c, 712, 352, 150, 216, isOpen(s, 'door') ? '#bfe8c8' : '#31405e', isOpen(s, 'door') ? '#3fae5f' : '#5d76a8', 5);
  box(c, 730, 372, 114, 74, '#1d2942', '#5d76a8'); text(c, isOpen(s, 'door') ? '☀ OUT!' : 'EXIT', 787, 409, 26, isOpen(s, 'door') ? '#1d5c2e' : '#ffe08a', 'center', 800);
  box(c, 748, 462, 78, 30, s.fuseIn ? '#0d2018' : '#26141a', s.fuseIn ? '#3fae5f' : '#e05260');
  text(c, s.fuseIn ? (s.focus === 'door' ? s.entry : '').padEnd(3, '·') : 'NO POWER', 787, 478, 17, s.fuseIn ? '#7dff9a' : '#ff9a9a', 'center', 800);
  text(c, s.fuseIn ? '⚡ FUSE IN' : 'needs ⚡ fuse', 787, 512, 15, '#cfe3ff', 'center', 700);
  lockTag(c, s, 'door', 787, 544);
  // hanging lamp + colour wash over the whole room
  c.strokeStyle = '#888'; c.lineWidth = 3; c.beginPath(); c.moveTo(465, 76); c.lineTo(465, 118); c.stroke();
  c.fillStyle = lamp; c.beginPath(); c.moveTo(425, 152); c.lineTo(505, 152); c.lineTo(478, 116); c.lineTo(452, 116); c.closePath(); c.fill();
  c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(465, 158, 13, 0, 7); c.fill();
  const wash = c.createRadialGradient(465, 165, 40, 465, 300, 620);
  wash.addColorStop(0, lamp + '55'); wash.addColorStop(1, lamp + '08'); c.fillStyle = wash; c.fillRect(24, 76, 860, 520);
  box(c, 398, 166, 134, 26, 'rgba(16,18,28,.85)', lamp); text(c, `💡 ${s.lamp.toUpperCase()} · L`, 465, 180, 15, lamp, 'center', 800);
  // focus ring
  const fr = HOTSPOT_RECTS[s.focus];
  if (fr && s.phase === 'play') { c.strokeStyle = '#ffe08a'; c.lineWidth = 3; c.setLineDash([8, 6]); rr(c, fr[0] - 5, fr[1] - 5, fr[2] + 10, fr[3] + 10, 12); c.stroke(); c.setLineDash([]); }
  c.restore();
  text(c, 'ONE ROOM · click hotspots or Tab + Enter', 760, 586, 12, '#7d86a3', 'center', 600);

  // ---- sidebar: rule, lamp, keypad, dials ----
  box(c, 900, 76, 364, 520, '#1a1e2e', '#343b57', 3);
  box(c, 916, 90, 332, 52, '#26203a', lamp, 3);
  text(c, 'RULE: ink reads ONLY in matching light', 1082, 108, 15, '#fff', 'center', 800);
  text(c, 'amber → cyan → violet · wrong light = gibberish', 1082, 129, 14, '#c9c2e8', 'center', 600);
  for (const b of BUTTONS) {
    const active = b.id === 'lamp-' + s.lamp;
    const col = b.id.startsWith('lamp-') ? LAMP_HEX[b.id.slice(5)] : null;
    box(c, b.x, b.y, b.w, b.h, active ? col : '#262c44', col || '#4a5478', active ? 4 : 2);
    let label = b.label;
    if (b.id.startsWith('dial-')) label = `${s.dials[+b.id.slice(5)]} ▲`;
    text(c, label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.id.startsWith('digit') ? 24 : 16, active ? '#14161f' : '#eef1ff', 'center', 800);
  }
  text(c, 'KEYPAD (safe / door)', 1012, 238, 15, '#9aa3ba', 'center', 800);
  text(c, 'CABINET', 1194, 238, 15, '#9aa3ba', 'center', 800);
  box(c, 916, 514, 332, 66, '#12151f', '#343b57');
  wrap(c, s.message, 930, 532, 304, 16, '#e8ecff');
  if (ui.stallHint) text(c, 'Stalled 45s — HINT is free to press (H), costs score', 1082, 592 - 2, 13, '#ffe08a', 'center', 700);

  // ---- inventory bar ----
  box(c, 16, 610, 1248, 92, '#1a1e2e', '#343b57', 3);
  text(c, '🎒 INVENTORY', 36, 634, 19, '#f2f4ff', 'left', 800);
  text(c, `clues read ${s.seenClues.length}/6 · click item keys: B battery`, 36, 664, 14, '#9aa3ba');
  ITEMS.forEach((it, i) => {
    const x = 330 + i * 225, owned = has(s, it.id) || (it.id === 'battery' && s.batteryUsed) || (it.id === 'fuse' && s.fuseIn);
    box(c, x, 624, 208, 64, owned ? '#23331f' : '#171b29', owned ? '#3fae5f' : '#343b57', owned ? 3 : 2);
    text(c, `${it.icon} ${it.label}`, x + 104, 648, 19, owned ? '#d8ffd8' : '#59617a', 'center', 800);
    text(c, owned ? (it.id === 'fuse' && s.fuseIn ? 'in the door' : it.id === 'battery' && s.batteryUsed ? 'used +60s' : 'found ✓') : 'not found yet', x + 104, 672, 13, owned ? '#9fe8a9' : '#59617a', 'center', 600);
  });

  if (s.phase === 'title') overlay(c, [
    ['🪞 MIRRORLIGHT ESCAPE', 52, '#fff'], ['One room. 3 locks. Ink that only reads in matching light.', 24, '#ffe08a'],
    ['Switch amber / cyan / violet — wrong light = gibberish.', 19, '#dfe6ff'],
    ['Click hotspots · L lamp · 0-9 keypad · Q/W/E dials · H hint · B battery', 19, '#aab3cc'],
    ['▶ CLICK / ENTER = NORMAL 300s · H = HARD 180s', 22, '#7dff9a'],
    ['3 locks · 6 clues · 4 items · 9 hotspots · 2 modes · 2 endings', 18, '#9aa3ba'],
  ]);
  if (s.phase === 'result') overlay(c, [
    [s.ending === 'escaped' ? '🔓 YOU ESCAPED!' : s.ending === 'alarm' ? '🚨 ALARM — SEALED IN' : '🌑 TIME UP — LAMP DEAD', 50, s.ending === 'escaped' ? '#7dff9a' : '#ff9a9a'],
    [`SCORE ${s.score} · locks ${s.opened.length}/3 · clues read ${s.seenClues.length}/6`, 26, '#ffe08a'],
    [`time left ${mm}:${ss} · strikes ${s.strikes}/3 · hints ${s.hintsUsed} · ${s.mode.toUpperCase()} mode`, 21, '#dfe6ff'],
    [s.ending === 'escaped' ? 'Amber safe, cyan cabinet, violet mirror — every ink matched.' : 'Match each clue ink to the lamp colour before typing its code.', 20, '#aab3cc'],
    ['▶ CLICK or press ENTER to play again', 24, '#7dff9a'],
  ]);
}
function wrap(c, t, x, y, maxW, size, color) {
  c.font = `600 ${size}px system-ui, sans-serif`;
  const words = t.split(' '); let line = '', yy = y;
  for (const w of words) { if (c.measureText(line + ' ' + w).width > maxW && line) { text(c, line, x, yy, size, color, 'left', 600); line = w; yy += size + 5; if (yy > y + 44) return; } else line = line ? line + ' ' + w : w; }
  if (line) text(c, line, x, yy, size, color, 'left', 600);
}
function overlay(c, lines) {
  c.fillStyle = 'rgba(8,10,18,.78)'; c.fillRect(24, 76, 860, 520);
  box(c, 90, 190, 728, 300, 'rgba(22,26,42,.96)', '#ffe08a', 3);
  lines.forEach(([t, size, col], i) => text(c, t, 454, 238 + i * 44, size, col, 'center', 800));
}
