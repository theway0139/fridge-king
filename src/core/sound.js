// ============================================================================
// WEB AUDIO API 合成音效引擎 (WEB AUDIO SYNTH)
// ============================================================================
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }
  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }
  playTone(freq, endFreq, duration, type = 'sine', vol = 0.12) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, this.ctx.currentTime + duration);
      }
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {}
  }
  tap() { this.playTone(460, 170, 0.055, 'triangle', 0.1); }
  crit() {
    this.playTone(220, 70, 0.14, 'sawtooth', 0.14);
    this.playTone(760, 320, 0.1, 'square', 0.07);
  }
  ult() {
    this.playTone(260, 880, 0.22, 'sine', 0.13);
    setTimeout(() => this.playTone(540, 1120, 0.22, 'triangle', 0.1), 70);
  }
  microwaveDing() {
    this.playTone(1318.5, 1318.5, 0.55, 'sine', 0.16);
    setTimeout(() => this.playTone(2637, 2637, 0.35, 'sine', 0.08), 20);
  }
  levelUp() {
    this.playTone(523, 659, 0.08, 'sine', 0.1);
    setTimeout(() => this.playTone(659, 784, 0.11, 'sine', 0.1), 60);
  }
  boxOpen() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.playTone(f, f * 1.04, 0.14, 'triangle', 0.1), i * 55);
    });
  }
  bossClear() {
    [440, 554, 659, 880].forEach((f, i) => {
      setTimeout(() => this.playTone(f, f, 0.16, 'square', 0.07), i * 75);
    });
  }
}

export const SFX = new SoundEngine();
