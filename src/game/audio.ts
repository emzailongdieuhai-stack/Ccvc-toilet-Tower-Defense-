import { SkillEffectType } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume = 0.12,
    delay = 0,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playShot(kind: 'laser' | 'sonic' | 'heavy' = 'laser') {
    if (kind === 'sonic') {
      this.playTone(210, 75, 0.14, 'sawtooth', 0.08);
    } else if (kind === 'heavy') {
      this.playTone(320, 65, 0.18, 'triangle', 0.12);
    } else {
      this.playTone(680, 220, 0.08, 'square', 0.05);
    }
  }

  playPlaceUnit() {
    this.playTone(240, 480, 0.11, 'triangle', 0.14);
    this.playTone(480, 720, 0.12, 'sine', 0.1, 0.06);
  }

  playUpgrade() {
    this.playTone(392, 523.25, 0.12, 'triangle', 0.13);
    this.playTone(523.25, 659.25, 0.14, 'triangle', 0.13, 0.08);
    this.playTone(659.25, 783.99, 0.18, 'sine', 0.14, 0.16);
  }

  playFlushDefeat() {
    this.playTone(340, 95, 0.16, 'sawtooth', 0.07);
  }

  playCoin() {
    this.playTone(987, 1318, 0.09, 'sine', 0.09);
  }

  playWaveStart() {
    this.playTone(220, 330, 0.22, 'sawtooth', 0.1);
    this.playTone(330, 440, 0.28, 'triangle', 0.12, 0.15);
  }

  playPulseSkill() {
    this.playTone(520, 110, 0.28, 'sawtooth', 0.15);
    this.playTone(180, 900, 0.22, 'sine', 0.12, 0.04);
  }

  playUnitSkill(effectType: SkillEffectType) {
    if (effectType === 'so_tan_cosmic_rod') {
      // Cosmic descent whoosh + Heavenly thunder boom + crystalline time-freeze chime
      this.playTone(1240, 95, 0.42, 'sawtooth', 0.14);
      this.playTone(95, 36, 0.85, 'triangle', 0.22, 0.28);
      this.playTone(523.25, 1046.5, 0.48, 'sine', 0.15, 0.28);
      this.playTone(783.99, 1567.98, 0.5, 'sine', 0.14, 0.34);
      this.playTone(1318.5, 659.25, 0.55, 'triangle', 0.12, 0.42);
    } else if (effectType === 'so_tan_cuu_ngu') {
      // Imperial dragon gong + soaring 9-ring golden chime
      this.playTone(88, 34, 0.9, 'triangle', 0.22);
      this.playTone(392, 784, 0.44, 'sine', 0.15, 0.04);
      this.playTone(587.33, 1174.66, 0.45, 'sine', 0.14, 0.11);
      this.playTone(987.77, 1975.53, 0.42, 'triangle', 0.12, 0.18);
    } else if (effectType === 'so_tan_tuong_van') {
      // Auspicious cloud cascade + 18-rod shimmering chimes
      this.playTone(659.25, 1318.5, 0.38, 'sine', 0.14);
      this.playTone(783.99, 1567.98, 0.38, 'sine', 0.13, 0.07);
      this.playTone(1046.5, 2093, 0.4, 'triangle', 0.12, 0.14);
      this.playTone(120, 42, 0.72, 'triangle', 0.2, 0.2);
    } else if (
      effectType === 'so_tan_form2_dragon' ||
      effectType === 'so_tan_form2_phoenix_tiger' ||
      effectType === 'so_tan_form2_supreme'
    ) {
      // Form 2 Four Sacred Beasts roaring celestial chord
      this.playTone(76, 30, 0.95, 'triangle', 0.24);
      this.playTone(1480, 120, 0.38, 'sawtooth', 0.14);
      this.playTone(523.25, 1046.5, 0.48, 'sine', 0.16, 0.05);
      this.playTone(783.99, 1567.98, 0.5, 'sine', 0.15, 0.12);
      this.playTone(1046.5, 2093, 0.55, 'triangle', 0.13, 0.2);
    } else if (effectType === 'divine_trinity') {
      this.playTone(110, 48, 0.72, 'triangle', 0.2);
      this.playTone(440, 880, 0.5, 'sine', 0.14, 0.02);
      this.playTone(659.25, 1318.5, 0.45, 'sine', 0.13, 0.07);
      this.playTone(880, 1760, 0.4, 'triangle', 0.11, 0.12);
      this.playTone(587.33, 293.66, 0.48, 'sawtooth', 0.09, 0.04);
    } else if (effectType === 'tai_chi_supreme') {
      this.playTone(130, 55, 0.55, 'triangle', 0.18);
      this.playTone(523.25, 1046.5, 0.42, 'sine', 0.14, 0.03);
      this.playTone(783.99, 1567.98, 0.35, 'sine', 0.11, 0.09);
      this.playTone(392, 196, 0.4, 'sawtooth', 0.09, 0.05);
    } else if (effectType === 'nuke' || effectType === 'orbital_carpet' || effectType === 'void_exec') {
      this.playTone(150, 38, 0.45, 'sawtooth', 0.16);
      this.playTone(560, 140, 0.32, 'triangle', 0.12, 0.04);
      this.playTone(980, 260, 0.24, 'sine', 0.09, 0.08);
    } else if (effectType === 'time_stop') {
      this.playTone(880, 220, 0.36, 'sine', 0.13);
      this.playTone(1320, 440, 0.28, 'triangle', 0.1, 0.06);
    } else if (effectType === 'lucky_nova' || effectType === 'economy_surge') {
      this.playTone(523, 1046, 0.22, 'sine', 0.12);
      this.playTone(659, 1318, 0.24, 'triangle', 0.11, 0.07);
    } else if (effectType === 'blade_storm') {
      this.playTone(720, 240, 0.16, 'sawtooth', 0.11);
      this.playTone(920, 310, 0.18, 'sawtooth', 0.1, 0.07);
    } else {
      this.playTone(460, 130, 0.24, 'triangle', 0.13);
      this.playTone(220, 740, 0.2, 'sine', 0.1, 0.03);
    }
  }

  playBaseHit() {
    this.playTone(150, 55, 0.22, 'square', 0.14);
  }

  playGachaSpin() {
    this.playTone(300, 600, 0.14, 'sine', 0.1);
    this.playTone(420, 840, 0.16, 'triangle', 0.1, 0.12);
  }

  playGachaReveal(isHighRarity: boolean) {
    if (isHighRarity) {
      this.playTone(523.25, 783.99, 0.16, 'triangle', 0.16);
      this.playTone(659.25, 1046.5, 0.22, 'sine', 0.18, 0.1);
      this.playTone(783.99, 1318.5, 0.3, 'sine', 0.16, 0.2);
    } else {
      this.playTone(440, 660, 0.18, 'triangle', 0.14);
    }
  }
}

export const soundEngine = new SoundEngine();
