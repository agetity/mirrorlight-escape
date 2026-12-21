// Tiny WebAudio feedback beeps — no audio files, no network.
let ctx = null;
export function beep(freq = 520) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq; o.type = 'sine';
    g.gain.setValueAtTime(0.06, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.16);
  } catch { /* sound is optional */ }
}
