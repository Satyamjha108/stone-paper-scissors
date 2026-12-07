/**
 * Procedural Web Audio synthesizer for Stone Paper Scissors Royale.
 * Crisp cadence beats, Stone impact thud, Paper whoosh, Scissors snip, and ambient lounge loop.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('rps_muted') === 'true';
    this.musicEnabled = false;
    this.musicTimer = null;
    this.musicStep = 0;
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
    localStorage.setItem('rps_muted', String(this.muted));
    if (this.muted) this.stopMusic();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  toggleMusic() {
    if (this.musicEnabled) {
      this.stopMusic();
      return false;
    }
    if (this.muted) this.setMuted(false);
    this.startMusic();
    return true;
  }

  startMusic() {
    if (this.musicTimer) return;
    this.musicEnabled = true;
    const lead = [329.63, 392.0, 440.0, 493.88, 587.33, 440.0];
    const bass = [110.0, 110.0, 146.83, 130.81];
    const tick = () => {
      if (!this.musicEnabled || this.muted) return;
      const f = lead[this.musicStep % lead.length];
      this.playTone({ freq: f, endFreq: f * 0.99, type: 'sine', duration: 0.28, gain: 0.025 });
      if (this.musicStep % 2 === 0) {
        const b = bass[Math.floor(this.musicStep / 2) % bass.length];
        this.playTone({ freq: b, type: 'triangle', duration: 0.45, gain: 0.03 });
      }
      this.musicStep += 1;
    };
    tick();
    this.musicTimer = setInterval(tick, 360);
  }

  stopMusic() {
    this.musicEnabled = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.1, gain = 0.14, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  cadenceBeat(beatIdx = 0) {
    const freqs = [220, 277.18, 329.63];
    const f = freqs[beatIdx % freqs.length];
    this.playTone({ freq: f, endFreq: f * 0.72, type: 'triangle', duration: 0.09, gain: 0.12 });
  }

  clashImpact(move, outcome) {
    if (move === 'stone' || move === 'flame') {
      this.playTone({ freq: 150, endFreq: 48, type: 'sine', duration: 0.18, gain: 0.2 });
    } else if (move === 'scissors') {
      this.playTone({ freq: 920, endFreq: 460, type: 'triangle', duration: 0.07, gain: 0.12 });
      this.playTone({ freq: 1120, endFreq: 540, type: 'triangle', duration: 0.07, gain: 0.11, delay: 0.06 });
    } else {
      this.playTone({ freq: 380, endFreq: 680, type: 'sine', duration: 0.14, gain: 0.12 });
    }

    if (outcome === 1) {
      this.playTone({ freq: 523.25, type: 'triangle', duration: 0.13, gain: 0.13, delay: 0.07 });
      this.playTone({ freq: 783.99, type: 'triangle', duration: 0.18, gain: 0.14, delay: 0.15 });
    } else if (outcome === 2) {
      this.playTone({ freq: 240, endFreq: 130, type: 'sawtooth', duration: 0.22, gain: 0.1, delay: 0.07 });
    } else {
      this.playTone({ freq: 440, type: 'sine', duration: 0.14, gain: 0.1, delay: 0.06 });
    }
  }

  shieldBlock() {
    this.playTone({ freq: 587.33, type: 'sine', duration: 0.15, gain: 0.14 });
    this.playTone({ freq: 880, type: 'triangle', duration: 0.2, gain: 0.14, delay: 0.08 });
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      this.playTone({ freq, type: 'triangle', duration: 0.26, gain: 0.15, delay: i * 0.095 });
    });
  }
}
