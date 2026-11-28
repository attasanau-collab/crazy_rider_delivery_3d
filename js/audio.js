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

  playTone(freq, type, duration, vol = 0.15, slideTo = null) {
    if (!GameState.save.settings.sound) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  },

  jump(isDouble = false) {
    this.playTone(isDouble ? 360 : 210, isDouble ? 'sine' : 'triangle', 0.2, 0.16, isDouble ? 760 : 440);
  },

  pickup() {
    this.playTone(540, 'sine', 0.12, 0.15, 900);
  },

  shoot() {
    this.playTone(480, 'sawtooth', 0.22, 0.16, 140);
  },

  boost() {
    this.playTone(180, 'sawtooth', 0.45, 0.18, 620);
  },

  skill() {
    this.playTone(440, 'sawtooth', 0.1, 0.16);
    setTimeout(() => this.playTone(660, 'sawtooth', 0.12, 0.18), 60);
    setTimeout(() => this.playTone(990, 'sine', 0.22, 0.2), 120);
  },

  explosion() {
    this.playTone(130, 'sawtooth', 0.35, 0.28);
    setTimeout(() => this.playTone(75, 'square', 0.45, 0.26), 80);
    setTimeout(() => this.playTone(45, 'sawtooth', 0.55, 0.24), 180);
  },

  bounce() {
    this.playTone(260, 'sine', 0.28, 0.2, 820);
  },

  hit() {
    this.playTone(160, 'square', 0.32, 0.22, 55);
  },

  deliver(success = true) {
    if (success) {
      this.playTone(523.25, 'triangle', 0.14, 0.2, 659.25);
      setTimeout(() => this.playTone(783.99, 'triangle', 0.28, 0.22, 1046.5), 110);
    } else {
      this.playTone(220, 'sawtooth', 0.35, 0.22, 110);
    }
  }
};
