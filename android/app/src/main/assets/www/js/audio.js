// Procedural Web Audio API soundtrack & SFX engine for Revelación RPG
// Zero external audio dependencies — works offline and on GitHub Pages.

class RevelacionAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.volume = 0.5;
    this.currentTheme = null;
    this.schedulerId = null;
    this.stepIndex = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.28;
      this.sfxGain.gain.value = 0.48;
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolume();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    this.applyVolume();
  }

  toggleMute() {
    this.muted = !this.muted;
    this.applyVolume();
    return this.muted;
  }

  applyVolume() {
    if (!this.masterGain || !this.ctx) return;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
  }

  stopMusic() {
    if (this.schedulerId) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.currentTheme = null;
  }

  playTheme(name) {
    if (this.currentTheme === name) return;
    this.stopMusic();
    this.currentTheme = name;
    this.stepIndex = 0;

    const themes = {
      title: {
        tempoMs: 420,
        chords: [
          [220, 261.63, 329.63], // Am
          [174.61, 220, 261.63], // F
          [196, 246.94, 293.66], // G
          [164.81, 196, 246.94], // Em
        ],
        lead: [440, 0, 523.25, 659.25, 587.33, 0, 523.25, 493.88, 392, 0, 440, 523.25, 493.88, 0, 329.63, 0],
        type: 'triangle',
        pad: true,
      },
      barrio: {
        tempoMs: 310,
        chords: [
          [261.63, 329.63, 392.00], // C
          [220.00, 261.63, 329.63], // Am
          [174.61, 220.00, 261.63], // F
          [196.00, 246.94, 293.66], // G
        ],
        lead: [523.25, 0, 659.25, 587.33, 523.25, 0, 440, 0, 349.23, 440, 523.25, 0, 392, 0, 493.88, 0],
        type: 'sine',
        pad: true,
        warm: true,
      },
      sacred: {
        tempoMs: 480,
        chords: [
          [146.83, 220.00, 293.66], // Dm
          [174.61, 220.00, 261.63], // F
          [196.00, 246.94, 293.66], // G
          [146.83, 220.00, 261.63], // Dm7
        ],
        lead: [587.33, 0, 523.25, 0, 440, 0, 523.25, 587.33, 659.25, 0, 587.33, 0, 440, 0, 392, 0],
        type: 'triangle',
        pad: true,
      },
      babel: {
        tempoMs: 260,
        chords: [
          [130.81, 155.56, 196.00], // Cm
          [116.54, 155.56, 196.00], // Eb/Bb
          [103.83, 130.81, 155.56], // Ab
          [123.47, 146.83, 196.00], // G
        ],
        lead: [523.25, 622.25, 587.33, 392, 466.16, 0, 392, 311.13, 349.23, 392, 466.16, 0, 392, 293.66, 246.94, 0],
        type: 'square',
        pad: true,
        cold: true,
      },
      desert: {
        tempoMs: 440,
        chords: [
          [164.81, 196.00, 246.94], // Em
          [174.61, 220.00, 246.94], // Fmaj7#11 vibe
          [164.81, 207.65, 246.94], // E Phrygian dominant
          [146.83, 174.61, 220.00], // Dm
        ],
        lead: [329.63, 349.23, 415.30, 440, 0, 415.30, 349.23, 329.63, 0, 293.66, 329.63, 415.30, 493.88, 0, 440, 0],
        type: 'sine',
        pad: true,
      },
      battle: {
        tempoMs: 185,
        chords: [
          [110.00, 164.81, 220.00], // Am
          [116.54, 174.61, 233.08], // Bb
          [98.00, 146.83, 196.00],  // Gm
          [110.00, 164.81, 207.65], // A
        ],
        lead: [440, 0, 440, 523.25, 587.33, 0, 523.25, 440, 392, 0, 440, 466.16, 440, 0, 329.63, 0],
        type: 'sawtooth',
        bassPulse: true,
      },
      boss: {
        tempoMs: 160,
        chords: [
          [92.50, 138.59, 185.00], // F#m
          [98.00, 146.83, 196.00], // G
          [82.41, 123.47, 164.81], // Em
          [92.50, 138.59, 174.61], // F#
        ],
        lead: [369.99, 440, 554.37, 0, 587.33, 554.37, 440, 369.99, 493.88, 0, 440, 392, 369.99, 329.63, 277.18, 0],
        type: 'sawtooth',
        bassPulse: true,
      }
    };

    const t = themes[name] || themes.barrio;
    this.schedulerId = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      const now = this.ctx.currentTime;
      const step = this.stepIndex % 16;
      const chordIdx = Math.floor(step / 4) % t.chords.length;

      // Chord pad every 4 steps
      if (t.pad && step % 4 === 0) {
        const dur = (t.tempoMs * 4.2) / 1000;
        t.chords[chordIdx].forEach((freq) => {
          this.playTone(freq, t.cold ? 'triangle' : 'sine', dur, now, 0.065, this.musicGain, 1200);
        });
      }

      // Driving bass for battle
      if (t.bassPulse) {
        const bassFreq = t.chords[chordIdx][0] * (step % 2 === 0 ? 1 : 0.995);
        this.playTone(bassFreq, 'triangle', (t.tempoMs * 0.85) / 1000, now, step % 2 === 0 ? 0.16 : 0.08, this.musicGain, 600);
      }

      // Lead melody
      const note = t.lead[step];
      if (note > 0) {
        const gainVal = t.type === 'sawtooth' ? 0.055 : t.type === 'square' ? 0.04 : 0.075;
        const cutoff = t.cold ? 950 : t.warm ? 1600 : 1900;
        this.playTone(note, t.type, (t.tempoMs * 0.9) / 1000, now, gainVal, this.musicGain, cutoff);
      }

      this.stepIndex++;
    }, t.tempoMs);
  }

  playTone(freq, type, dur, startTime, peakGain, dest, filterFreq = 1800) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.03, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest || this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  sfx(type) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    switch (type) {
      case 'step':
        this.playTone(130 + Math.random() * 25, 'triangle', 0.04, now, 0.04, this.sfxGain, 450);
        break;
      case 'talk':
        this.playTone(520 + Math.random() * 140, 'sine', 0.035, now, 0.055, this.sfxGain, 1600);
        break;
      case 'select':
        this.playTone(587.33, 'triangle', 0.07, now, 0.14);
        this.playTone(880, 'sine', 0.09, now + 0.04, 0.12);
        break;
      case 'hit':
        this.playTone(150, 'sawtooth', 0.11, now, 0.22, this.sfxGain, 700);
        this.playTone(80, 'square', 0.14, now + 0.03, 0.16, this.sfxGain, 400);
        break;
      case 'crit':
        this.playTone(320, 'sawtooth', 0.08, now, 0.24, this.sfxGain, 1600);
        this.playTone(640, 'square', 0.12, now + 0.05, 0.18, this.sfxGain, 2200);
        break;
      case 'shot':
        this.playTone(220, 'sawtooth', 0.09, now, 0.3, this.sfxGain, 2400);
        this.playTone(65, 'square', 0.22, now + 0.02, 0.26, this.sfxGain, 500);
        break;
      case 'heal':
        [440, 554.37, 659.25, 880].forEach((f, i) => {
          this.playTone(f, 'sine', 0.22, now + i * 0.06, 0.12);
        });
        break;
      case 'thunder':
        this.playTone(72, 'sawtooth', 0.65, now, 0.28, this.sfxGain, 260);
        this.playTone(55, 'triangle', 0.9, now + 0.1, 0.24, this.sfxGain, 200);
        break;
      case 'achievement':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.playTone(f, 'triangle', 0.26, now + i * 0.08, 0.16);
        });
        break;
      case 'victory':
        [392, 493.88, 587.33, 783.99].forEach((f, i) => {
          this.playTone(f, 'triangle', 0.34, now + i * 0.12, 0.18);
        });
        break;
      case 'error':
        this.playTone(190, 'square', 0.14, now, 0.12, this.sfxGain, 600);
        break;
      default:
        this.playTone(440, 'sine', 0.06, now, 0.08);
    }
  }
}

window.audio = new RevelacionAudio();
