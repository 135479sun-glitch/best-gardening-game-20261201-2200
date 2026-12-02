// Synthesised sound for Wrenhollow Garden: every effect and the gentle
// music loop are built with the Web Audio API, so the game ships no audio
// files and makes no network request. All sound starts only after a user
// gesture (or a shot scene), and the M key / mute button silences it.

const NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C major pentatonic

export class GardenAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
    } catch {
      return false;
    }
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.stopMusic();
  }

  /** A short oscillator blip: frequency, seconds, wave shape, volume. */
  blip(freq, seconds, type = 'sine', volume = 0.12, when = 0) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  /** Filtered noise, used for watering. */
  noise(seconds, volume = 0.08) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  plant() { this.blip(220, 0.12, 'triangle', 0.14); this.blip(330, 0.1, 'sine', 0.08, 0.05); }
  water() { this.noise(0.45, 0.09); this.blip(660, 0.08, 'sine', 0.05, 0.3); }
  harvest() { [523.25, 659.25, 783.99].forEach((f, i) => this.blip(f, 0.14, 'triangle', 0.12, i * 0.07)); }
  coin() { this.blip(988, 0.1, 'sine', 0.1); this.blip(1319, 0.16, 'sine', 0.1, 0.07); }
  error() { this.blip(140, 0.18, 'square', 0.07); }
  spray() { this.noise(0.25, 0.07); }
  dig() { this.blip(180, 0.1, 'triangle', 0.12); this.noise(0.15, 0.05); }
  chime() { [783.99, 1046.5].forEach((f, i) => this.blip(f, 0.25, 'sine', 0.1, i * 0.12)); }
  crow() { this.blip(320, 0.12, 'sawtooth', 0.05); this.blip(280, 0.12, 'sawtooth', 0.05, 0.12); }

  /** A slow pentatonic pluck loop, one note every 0.55s. */
  startMusic() {
    if (this.musicTimer || this.muted || !this.ensure()) return;
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const note = NOTES[this.musicStep % NOTES.length];
      this.musicStep += 1;
      // A soft pluck: quick attack, long decay.
      this.blip(note, 0.9, 'triangle', 0.045);
      if (this.musicStep % 4 === 0) this.blip(note / 2, 1.1, 'sine', 0.035);
    }, 550);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
