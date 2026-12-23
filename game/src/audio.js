// Tiny WebAudio synth: every sound is made in code, so the game loads no
// audio files. All calls are guarded — silence is always acceptable.
let ctx = null;

function audio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, gainValue, slideTo) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(gainValue || 0.08, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish; a failure here never stops the race.
  }
}

export const sfx = {
  unlock() { audio(); },
  beep(final) { tone(final ? 880 : 440, 0.14, 'square', 0.09); },
  go() { tone(660, 0.1, 'square', 0.09); tone(990, 0.28, 'square', 0.1); },
  pickup() { tone(520, 0.09, 'sine', 0.1, 940); },
  boost() { tone(220, 0.35, 'sawtooth', 0.07, 880); },
  hit() { tone(160, 0.25, 'sawtooth', 0.12, 60); },
  lap() { tone(523, 0.12, 'triangle', 0.1); tone(784, 0.2, 'triangle', 0.1); },
  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => {
      window.setTimeout(() => tone(f, 0.22, 'triangle', 0.1), i * 130);
    });
  },
};
