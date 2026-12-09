import { BGM_TRACKS } from '../data/bgmTracks.js';

const midiToFreq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// ============================================================================
// WEB AUDIO API 合成音效 + 4 轨动态自适应 BGM 音序器
// （零外部音频资源，完全离线运行，预留后台生命周期暂停/恢复接口）
// ============================================================================
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;      // 战斗 SFX 开关
    this.bgmEnabled = true;   // 背景音乐 BGM 开关
    this.bgmVolume = 0.24;    // 温和不盖过音效的 BGM 总音量
    this.bgmBus = null;
    this.bgmFilter = null;
    this.noiseBuffer = null;

    // 音序器状态（Lookahead 精确定时，避免 JS setInterval 抖动）
    this.currentTrackId = 'main';
    this.currentStep = 0;
    this.nextNoteTime = 0;
    this.schedulerTimer = null;
    this.isPausedByBackground = false;
    this.unlocked = false;
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        // 构建温润的 BGM 母带链：音轨 -> 低通柔化滤镜 -> BGM 总增益 -> 扬声器
        this.bgmFilter = this.ctx.createBiquadFilter();
        this.bgmFilter.type = 'lowpass';
        this.bgmFilter.frequency.value = 2800;
        this.bgmFilter.Q.value = 0.7;

        this.bgmBus = this.ctx.createGain();
        this.bgmBus.gain.value = this.bgmEnabled ? this.bgmVolume : 0.0001;

        this.bgmFilter.connect(this.bgmBus);
        this.bgmBus.connect(this.ctx.destination);
      }
    }
    if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.unlocked = true;
    }
  }

  // 首次用户交互解锁移动端 AudioContext 并启动 BGM
  unlockAndStartBgm() {
    try {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        this.ctx.resume().then(() => {
          this.unlocked = true;
          if (this.bgmEnabled && !this.isPausedByBackground) {
            this.startBgmScheduler();
          }
        }).catch(() => {});
      } else {
        this.unlocked = true;
        if (this.bgmEnabled && !this.isPausedByBackground) {
          this.startBgmScheduler();
        }
      }
    } catch (e) {}
  }

  // 缓存 0.25s 白噪声 Buffer（用于合成军鼓与踩镲，零重复分配）
  getNoiseBuffer() {
    if (this.noiseBuffer || !this.ctx) return this.noiseBuffer;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.25);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  // 开关 BGM（平滑淡入/淡出，避免爆音）
  setBgmEnabled(flag) {
    this.bgmEnabled = Boolean(flag);
    if (!this.ctx || !this.bgmBus) {
      if (this.bgmEnabled && this.unlocked) this.unlockAndStartBgm();
      return;
    }
    const now = this.ctx.currentTime;
    try {
      this.bgmBus.gain.cancelScheduledValues(now);
      this.bgmBus.gain.setValueAtTime(Math.max(0.0001, this.bgmBus.gain.value), now);
      if (this.bgmEnabled && !this.isPausedByBackground) {
        this.bgmBus.gain.linearRampToValueAtTime(this.bgmVolume, now + 0.16);
        this.startBgmScheduler();
      } else {
        this.bgmBus.gain.linearRampToValueAtTime(0.0001, now + 0.14);
        this.stopBgmScheduler();
      }
    } catch (e) {}
  }

  // 切换曲目：'main' | 'boss' | 'fever'
  setBgmTrack(trackId) {
    if (!BGM_TRACKS[trackId] || this.currentTrackId === trackId) return;
    this.currentTrackId = trackId;
    this.currentStep = 0;

    if (this.ctx && this.bgmBus && this.bgmFilter && this.bgmEnabled && !this.isPausedByBackground) {
      const now = this.ctx.currentTime;
      const track = BGM_TRACKS[trackId];
      try {
        // 轻微音量过门与滤波过渡，让曲目切换丝滑不突兀
        this.bgmFilter.frequency.setTargetAtTime(track.leadCutoff || 2400, now, 0.08);
        this.bgmBus.gain.cancelScheduledValues(now);
        this.bgmBus.gain.setValueAtTime(Math.max(0.0001, this.bgmBus.gain.value), now);
        this.bgmBus.gain.linearRampToValueAtTime(this.bgmVolume * 0.35, now + 0.07);
        this.bgmBus.gain.linearRampToValueAtTime(this.bgmVolume, now + 0.22);
      } catch (e) {}
      this.nextNoteTime = Math.max(this.nextNoteTime, now + 0.04);
      this.startBgmScheduler();
    }
  }

  // 页面切后台 / Capacitor App Pause 时静音暂停并挂起上下文，回前台无缝恢复
  setBackgroundPaused(paused) {
    this.isPausedByBackground = Boolean(paused);
    if (!this.ctx || !this.bgmBus) return;
    const now = this.ctx.currentTime;
    if (this.isPausedByBackground) {
      this.stopBgmScheduler();
      try {
        this.bgmBus.gain.cancelScheduledValues(now);
        this.bgmBus.gain.setTargetAtTime(0.0001, now, 0.04);
      } catch (e) {}
      if (this.ctx.state === 'running' && typeof this.ctx.suspend === 'function') {
        this.ctx.suspend().catch(() => {});
      }
    } else {
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        this.ctx.resume().catch(() => {});
      }
      if (this.bgmEnabled) {
        try {
          this.bgmBus.gain.cancelScheduledValues(now);
          this.bgmBus.gain.setTargetAtTime(this.bgmVolume, now, 0.08);
        } catch (e) {}
        this.startBgmScheduler();
      }
    }
  }

  startBgmScheduler() {
    if (this.schedulerTimer || !this.ctx || !this.bgmEnabled || this.isPausedByBackground) return;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.schedulerTimer = window.setInterval(() => this.scheduleAhead(), 25);
  }

  stopBgmScheduler() {
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  scheduleAhead() {
    if (!this.ctx || !this.bgmEnabled || this.isPausedByBackground) {
      this.stopBgmScheduler();
      return;
    }
    if (this.ctx.state !== 'running') return;

    const track = BGM_TRACKS[this.currentTrackId] || BGM_TRACKS.main;
    const stepDuration = 60 / track.bpm / 4; // 16 分音符时长
    const lookahead = 0.11;

    // 防止切回页面时时间差过大造成音符堆积
    if (this.nextNoteTime < this.ctx.currentTime - 0.15) {
      this.nextNoteTime = this.ctx.currentTime + 0.04;
    }

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      this.scheduleStep(track, this.currentStep, this.nextNoteTime, stepDuration);
      this.nextNoteTime += stepDuration;
      this.currentStep = (this.currentStep + 1) % track.steps;
    }
  }

  scheduleStep(track, step, time, stepDur) {
    const leadMidi = track.lead[step];
    const bassMidi = track.bass[step];
    const arpMidi = track.arp[step];

    if (leadMidi) {
      // 检查下一步是否休止，适当延长主旋律连音感
      const nextLead = track.lead[(step + 1) % track.steps];
      const dur = nextLead ? stepDur * 0.92 : stepDur * 1.65;
      this.playBgmVoice(midiToFreq(leadMidi), time, dur, track.leadWave, track.leadVol, 0.012);
    }

    if (bassMidi) {
      this.playBgmVoice(midiToFreq(bassMidi), time, stepDur * 1.35, track.bassWave, track.bassVol, 0.008);
    }

    if (arpMidi) {
      this.playBgmVoice(midiToFreq(arpMidi), time, stepDur * 0.72, track.arpWave, track.arpVol, 0.006);
    }

    if (track.kick[step]) this.playDrumKick(time, track.drumVol);
    if (track.snare[step]) this.playDrumSnare(time, track.drumVol * 0.62);
    if (track.hat[step]) this.playDrumHat(time, track.drumVol * (step % 2 === 0 ? 0.24 : 0.14));
  }

  // 合成旋律/贝斯/琶音音符（软起音 + 指数平滑衰减，不产生爆音）
  playBgmVoice(freq, time, duration, waveType, peakVol, attack = 0.01) {
    if (!this.ctx || !this.bgmFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = waveType;
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakVol, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    osc.connect(gain);
    gain.connect(this.bgmFilter);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  // 合成底鼓 Kick（低频正弦俯冲）
  playDrumKick(time, vol) {
    if (!this.ctx || !this.bgmBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    osc.connect(gain);
    gain.connect(this.bgmBus);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  // 合成清脆轻军鼓 Snare（带通噪声 + 鼓腔音）
  playDrumSnare(time, vol) {
    if (!this.ctx || !this.bgmBus) return;
    const buffer = this.getNoiseBuffer();
    if (!buffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, time);
    filter.Q.value = 0.9;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmBus);
    src.start(time);
    src.stop(time + 0.11);
  }

  // 合成细碎踩镲 Hi-Hat（高通极短噪声）
  playDrumHat(time, vol) {
    if (!this.ctx || !this.bgmBus) return;
    const buffer = this.getNoiseBuffer();
    if (!buffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6800, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.038);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmBus);
    src.start(time);
    src.stop(time + 0.045);
  }

  // ============================================================================
  // 原有战斗 SFX 合成音效（100% 向下兼容）
  // ============================================================================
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
