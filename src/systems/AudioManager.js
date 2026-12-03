/**
 * All music and SFX are synthesised live with the Web Audio API — no assets.
 * Two buses: `musicGain` and `sfxGain`, both behind `masterGain`.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicOn = true;
    this.sfxOn = true;
    this.musicTimer = null;
    this.step = 0;
    this.intensity = 0;
    this.nextNoteTime = 0;
    this.unlocked = false;
  }

  ensureContext() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.85;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.5;
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.9;
    this.sfxGain.connect(this.masterGain);

    // Gentle master limiter so stacked SFX never clip.
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.ratio.value = 6;
    comp.connect(this.masterGain);
    this.musicGain.disconnect();
    this.sfxGain.disconnect();
    this.musicGain.connect(comp);
    this.sfxGain.connect(comp);
    return this.ctx;
  }

  unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    const wasLocked = !this.unlocked;
    this.unlocked = true;
    if (wasLocked && this.musicOn) this.startMusic();
  }

  setMusic(on) {
    this.musicOn = on;
    // Never create the AudioContext before a user gesture (autoplay policy).
    if (!this.ctx) return;
    this.musicGain.gain.setTargetAtTime(on ? 0.5 : 0, this.ctx.currentTime, 0.08);
    if (on) this.startMusic();
    else this.stopMusic();
  }

  setSfx(on) {
    this.sfxOn = on;
    if (this.sfxGain) this.sfxGain.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.05);
  }

  tone({ freq = 440, type = 'sine', dur = 0.18, gain = 0.2, glide = null, dest = null, attack = 0.006 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (glide != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, glide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(dest ?? this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise({ dur = 0.2, gain = 0.2, filterFreq = 1200, type = 'lowpass' }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  // ---- SFX -----------------------------------------------------------------
  play(name) {
    if (!this.sfxOn) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state === 'suspended') return;
    switch (name) {
      case 'bounce':
        this.tone({ freq: 330, glide: 620, dur: 0.14, gain: 0.16, type: 'triangle' });
        break;
      case 'spring':
        this.tone({ freq: 260, glide: 1200, dur: 0.3, gain: 0.18, type: 'square' });
        this.noise({ dur: 0.14, gain: 0.06, filterFreq: 2600 });
        break;
      case 'orb':
        this.tone({ freq: 880, dur: 0.1, gain: 0.14, type: 'sine' });
        this.tone({ freq: 1320, dur: 0.14, gain: 0.1, glide: 1560, type: 'sine' });
        break;
      case 'stomp':
        this.tone({ freq: 180, glide: 70, dur: 0.18, gain: 0.2, type: 'square' });
        break;
      case 'shoot':
        this.tone({ freq: 900, glide: 300, dur: 0.1, gain: 0.1, type: 'sawtooth' });
        break;
      case 'powerup':
        [520, 660, 780, 1040].forEach((f, i) =>
          setTimeout(() => this.tone({ freq: f, dur: 0.16, gain: 0.12, type: 'triangle' }), i * 70),
        );
        break;
      case 'hurt':
        this.tone({ freq: 300, glide: 90, dur: 0.4, gain: 0.22, type: 'sawtooth' });
        this.noise({ dur: 0.3, gain: 0.12, filterFreq: 700 });
        break;
      case 'shield':
        this.tone({ freq: 700, glide: 1400, dur: 0.25, gain: 0.14, type: 'sine' });
        break;
      case 'levelup':
        [523, 659, 784, 1046, 1318].forEach((f, i) =>
          setTimeout(() => this.tone({ freq: f, dur: 0.2, gain: 0.1, type: 'triangle' }), i * 90),
        );
        break;
      case 'ui':
        this.tone({ freq: 640, dur: 0.07, gain: 0.08, type: 'sine' });
        break;
      case 'gameover':
        [440, 392, 330, 262].forEach((f, i) =>
          setTimeout(() => this.tone({ freq: f, dur: 0.32, gain: 0.14, type: 'triangle' }), i * 150),
        );
        break;
      default:
        break;
    }
  }

  // ---- Music ---------------------------------------------------------------
  startMusic() {
    if (!this.musicOn || !this.unlocked) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.musicTimer) return;
    this.step = 0;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.musicTimer = setInterval(() => this.scheduleMusic(), 60);
  }

  stopMusic() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  setIntensity(v) {
    this.intensity = Math.max(0, Math.min(1, v));
  }

  /** A little 8-bar pentatonic sky loop that thickens as you climb. */
  scheduleMusic() {
    const ctx = this.ctx;
    if (!ctx || !this.musicOn) return;
    const bpm = 104;
    const eighth = 60 / bpm / 2;
    while (this.nextNoteTime < ctx.currentTime + 0.25) {
      this.playStep(this.step, this.nextNoteTime, eighth);
      this.nextNoteTime += eighth;
      this.step = (this.step + 1) % 64;
    }
  }

  playStep(step, when, dur) {
    const ctx = this.ctx;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    const root = 196; // G3
    const bar = Math.floor(step / 8) % 8;
    const beat = step % 8;

    const note = (semis, octave, type, gain, length) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const f = root * Math.pow(2, (semis + octave * 12) / 12);
      osc.type = type;
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(gain, when + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, when + length);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(when);
      osc.stop(when + length + 0.05);
    };

    // Pad / arpeggio melody
    const melodyIdx = (bar * 3 + beat) % scale.length;
    if (beat % 2 === 0) note(scale[melodyIdx] + 12, 0, 'triangle', 0.09 + this.intensity * 0.05, dur * 1.7);

    // Bass on the downbeat
    if (beat === 0 || beat === 4) note(scale[bar % 4] - 12, 0, 'sine', 0.12, dur * 3.2);

    // Hat/percussion once things heat up
    if (this.intensity > 0.25 && beat % 2 === 1) {
      const len = Math.floor(ctx.sampleRate * 0.04);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6000;
      const g = ctx.createGain();
      g.gain.value = 0.05 + this.intensity * 0.06;
      src.connect(hp);
      hp.connect(g);
      g.connect(this.musicGain);
      src.start(when);
    }

    // Counter-melody in the deep sky
    if (this.intensity > 0.6 && beat === 6)
      note(scale[(melodyIdx + 3) % scale.length] + 24, 0, 'square', 0.035, dur * 2);
  }

  destroy() {
    this.stopMusic();
    if (this.ctx) this.ctx.close();
    this.ctx = null;
  }
}
