// Procedural WebAudio synthesizer for sound effects and the gramophone melody.
// Zero external audio files; works completely offline in desktop browsers.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.melodyTimer = null;
    this.melodyStep = 0;
    this.onMelodyEnd = null;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      this.stopGramophone();
    }
  }

  playTone(freq, duration, type = 'sine', volume = 0.08, delay = 0, slideTo = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playStep() {
    this.playTone(135 + Math.random() * 25, 0.055, 'triangle', 0.035, 0, 85);
  }

  playClick() {
    this.playTone(540, 0.04, 'sine', 0.045, 0, 660);
  }

  playPickup() {
    this.playTone(523.25, 0.11, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.08, 0.07);
    this.playTone(783.99, 0.2, 'sine', 0.09, 0.14);
  }

  playUnlock() {
    this.playTone(320, 0.07, 'square', 0.05, 0, 220);
    this.playTone(640, 0.08, 'triangle', 0.07, 0.07, 880);
    this.playTone(987.77, 0.14, 'sine', 0.07, 0.14);
  }

  playCatMeow() {
    this.playTone(520, 0.18, 'triangle', 0.07, 0, 740);
    this.playTone(720, 0.22, 'sine', 0.06, 0.14, 460);
  }

  playCatPurr() {
    this.playTone(110, 0.18, 'triangle', 0.05, 0, 125);
    this.playTone(116, 0.18, 'triangle', 0.045, 0.2, 108);
  }

  playOilPour() {
    const notes = [330, 392, 440, 523.25, 587.33];
    notes.forEach((n, i) => {
      this.playTone(n, 0.11, 'sine', 0.05, i * 0.065, n * 1.06);
    });
  }

  playLanternBloom() {
    // Match strike + warm lantern chord bloom
    this.playTone(1180, 0.07, 'sawtooth', 0.035, 0, 420);
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
    chord.forEach((freq, idx) => {
      this.playTone(freq, 0.75, idx < 3 ? 'triangle' : 'sine', 0.06, 0.09 + idx * 0.055);
    });
  }

  playGramophone(onComplete) {
    this.stopGramophone();
    this.onMelodyEnd = onComplete || null;
    // Original gentle pentatonic tea-house waltz (C major pentatonic)
    const melody = [
      [523.25, 0.26], [659.25, 0.26], [783.99, 0.36],
      [659.25, 0.24], [587.33, 0.26], [523.25, 0.38],
      [440.0, 0.26], [523.25, 0.26], [659.25, 0.36],
      [587.33, 0.26], [523.25, 0.26], [392.0, 0.42],
      [523.25, 0.24], [659.25, 0.24], [783.99, 0.3],
      [880.0, 0.28], [783.99, 0.28], [659.25, 0.32],
      [587.33, 0.28], [659.25, 0.28], [523.25, 0.52],
    ];
    this.melodyStep = 0;

    const scheduleNext = () => {
      if (this.melodyStep >= melody.length) {
        this.melodyTimer = null;
        if (this.onMelodyEnd) {
          const cb = this.onMelodyEnd;
          this.onMelodyEnd = null;
          cb();
        }
        return;
      }
      const [freq, dur] = melody[this.melodyStep];
      if (!this.muted) {
        // Warm brass gramophone tone + soft harmonic
        this.playTone(freq, dur * 0.92, 'triangle', 0.065, 0);
        this.playTone(freq * 0.5, dur * 0.9, 'sine', 0.035, 0);
      }
      this.melodyStep += 1;
      this.melodyTimer = window.setTimeout(scheduleNext, dur * 920);
    };

    scheduleNext();
  }

  stopGramophone() {
    if (this.melodyTimer !== null) {
      window.clearTimeout(this.melodyTimer);
      this.melodyTimer = null;
    }
    this.onMelodyEnd = null;
  }
}

export const sound = new SoundEngine();
