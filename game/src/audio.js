// WebAudio synth only — no audio files. The context is created on the first user
// gesture; every call is guarded, so headless screenshots and muted tabs never throw.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const t = ac.currentTime + when;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    } catch {
      // Audio is decoration; a failure never breaks the game.
    }
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    click() { tone(660, 0.07, 'triangle', 0.07); },
    pickup() { tone(523, 0.12, 'sine', 0.1); tone(784, 0.18, 'sine', 0.1, 0.09); },
    talk() { tone(392, 0.08, 'sine', 0.06); },
    repair() { tone(1180, 0.06, 'square', 0.05); tone(1560, 0.1, 'square', 0.05, 0.07); tone(2093, 0.16, 'sine', 0.07, 0.14); },
    wrong() { tone(220, 0.14, 'sawtooth', 0.05, 0, 160); },
    scene() { tone(330, 0.12, 'triangle', 0.06); tone(440, 0.16, 'triangle', 0.06, 0.1); },
    win() {
      const notes = [523, 659, 784, 1047, 784, 1047, 1319];
      notes.forEach((n, i) => tone(n, 0.22, 'triangle', 0.09, i * 0.13));
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
  };
}
