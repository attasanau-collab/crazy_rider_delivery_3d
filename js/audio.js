// ==========================================
// audio.js - ระบบเสียงเอฟเฟกต์ Web Audio API
// ==========================================

const SoundFX = {
  ctx: null,

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },

  playTone(freq, endFreq, duration, type = 'sine', vol = 0.14) {
    if (typeof GameState !== 'undefined' && !GameState.save.settings.sound) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  },

  jump(isDouble = false) {
    if (isDouble) {
      this.playTone(360, 780, 0.2, 'triangle', 0.18);
    } else {
      this.playTone(210, 460, 0.16, 'sine', 0.16);
    }
  },

  pickup() {
    this.playTone(540, 960, 0.12, 'sine', 0.13);
  },

  boost() {
    this.playTone(130, 560, 0.36, 'sawtooth', 0.15);
  },

  shoot() {
    this.playTone(720, 170, 0.22, 'square', 0.12);
  },

  hit() {
    this.playTone(150, 42, 0.32, 'sawtooth', 0.22);
  },

  explosion() {
    this.playTone(110, 28, 0.55, 'sawtooth', 0.28);
    setTimeout(() => this.playTone(85, 24, 0.45, 'square', 0.22), 70);
  },

  skill() {
    this.playTone(320, 880, 0.25, 'triangle', 0.2);
    setTimeout(() => this.playTone(520, 1180, 0.22, 'sine', 0.16), 90);
  },

  bounce() {
    this.playTone(180, 680, 0.26, 'sine', 0.2);
  },

  countdown(finalGo = false) {
    if (finalGo) {
      this.playTone(880, 1320, 0.28, 'triangle', 0.22);
    } else {
      this.playTone(440, 440, 0.14, 'sine', 0.16);
    }
  },

  deliver(success = true) {
    if (success) {
      this.playTone(523.25, 659.25, 0.16, 'triangle', 0.18);
      setTimeout(() => this.playTone(659.25, 1046.5, 0.28, 'triangle', 0.2), 130);
    } else {
      this.playTone(200, 95, 0.34, 'sawtooth', 0.18);
    }
  }
};
