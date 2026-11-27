// Every sound in Gobble Run is synthesized with WebAudio — no audio files, no
// network. The bank stays silent until the player first presses a key or clicks
// (browsers require a gesture), and M toggles it off entirely.
export function createSoundBank() {
  let context = null;
  let muted = false;
  let melodyTimer = null;
  let melodyStep = 0;

  // A short pentatonic pluck that loops quietly under play, like a banjo on a porch.
  const MELODY = [392, 0, 440, 0, 523, 0, 440, 330, 392, 0, 494, 0, 523, 587, 523, 0];

  function ensure() {
    if (context) return context;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    return context;
  }

  function tone(freq, seconds, type, volume, when = 0, slideTo = null) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function gobble() {
    // Two quick descending clucks, the turkey's signature.
    tone(520, 0.09, 'square', 0.12, 0, 340);
    tone(470, 0.09, 'square', 0.12, 0.1, 300);
    tone(620, 0.07, 'square', 0.08, 0.2, 420);
  }

  function jump() {
    tone(300, 0.16, 'sine', 0.14, 0, 640);
  }

  function dash() {
    tone(900, 0.12, 'sawtooth', 0.06, 0, 300);
  }

  function corn() {
    tone(880, 0.08, 'triangle', 0.14);
    tone(1318, 0.12, 'triangle', 0.1, 0.06);
  }

  function thud() {
    tone(140, 0.18, 'sine', 0.22, 0, 60);
    tone(90, 0.12, 'square', 0.08, 0.02, 50);
  }

  function knifeWhizz() {
    tone(1400, 0.18, 'sawtooth', 0.04, 0, 500);
  }

  function farmerYell() {
    // "HEY!" — a gruff falling shout.
    tone(220, 0.28, 'sawtooth', 0.16, 0, 110);
    tone(165, 0.22, 'sawtooth', 0.12, 0.1, 90);
  }

  function caught() {
    tone(392, 0.22, 'triangle', 0.18, 0, 370);
    tone(311, 0.22, 'triangle', 0.18, 0.2, 294);
    tone(233, 0.5, 'triangle', 0.2, 0.4, 220);
  }

  function escaped() {
    // A little victory fanfare, rising and bright.
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.16, i * 0.13));
    tone(1319, 0.5, 'triangle', 0.14, 0.55);
  }

  function stageClear() {
    tone(659, 0.14, 'triangle', 0.14);
    tone(784, 0.14, 'triangle', 0.14, 0.12);
    tone(988, 0.26, 'triangle', 0.14, 0.24);
  }

  function startMelody() {
    if (melodyTimer !== null || muted) return;
    melodyTimer = window.setInterval(() => {
      if (muted) return;
      const freq = MELODY[melodyStep % MELODY.length];
      melodyStep += 1;
      if (freq > 0) tone(freq, 0.22, 'triangle', 0.045);
    }, 170);
  }

  function stopMelody() {
    if (melodyTimer !== null) {
      window.clearInterval(melodyTimer);
      melodyTimer = null;
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    setMuted(value) {
      muted = value;
      if (muted) stopMelody();
    },
    isMuted() {
      return muted;
    },
    gobble,
    jump,
    dash,
    corn,
    thud,
    knifeWhizz,
    farmerYell,
    caught,
    escaped,
    stageClear,
    startMelody,
    stopMelody,
  };
}
