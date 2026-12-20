import { SkillEffectType } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmEnabled = true;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopChristmasBgm();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setBgmEnabled(enabled: boolean) {
    this.bgmEnabled = enabled;
    if (!enabled) {
      this.stopChristmasBgm();
    }
  }

  isBgmEnabled(): boolean {
    return this.bgmEnabled;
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

  // Cheerful Christmas chime loop (Jingle Bells + Deck the Halls motif)
  private readonly xmasMelody: Array<[number, number, number?]> = [
    [659.25, 0.24, 130.81], [659.25, 0.24], [659.25, 0.45, 196.0], [0, 0.05],
    [659.25, 0.24, 130.81], [659.25, 0.24], [659.25, 0.45, 196.0], [0, 0.05],
    [659.25, 0.24, 174.61], [783.99, 0.24], [523.25, 0.32, 130.81], [587.33, 0.18], [659.25, 0.55, 196.0],
    [698.46, 0.24, 174.61], [698.46, 0.24], [698.46, 0.3], [698.46, 0.18],
    [698.46, 0.24, 130.81], [659.25, 0.24], [659.25, 0.24], [659.25, 0.2],
    [659.25, 0.24, 196.0], [587.33, 0.24], [587.33, 0.24], [659.25, 0.28], [587.33, 0.32], [783.99, 0.52, 196.0],
  ];

  startChristmasBgm() {
    if (this.muted || !this.bgmEnabled || this.bgmTimer !== null) return;
    const scheduleNext = () => {
      if (this.muted || !this.bgmEnabled) {
        this.bgmTimer = null;
        return;
      }
      const [freq, dur, bass] = this.xmasMelody[this.bgmStep % this.xmasMelody.length];
      this.bgmStep = (this.bgmStep + 1) % this.xmasMelody.length;
      if (freq > 0 && this.ctx && this.ctx.state === 'running') {
        this.playTone(freq, freq * 1.003, Math.min(0.45, dur * 0.92), 'sine', 0.036);
        this.playTone(freq * 2, freq * 2, Math.min(0.18, dur * 0.4), 'triangle', 0.014);
        if (bass) {
          this.playTone(bass, bass, dur * 1.15, 'triangle', 0.024);
        }
      }
      this.bgmTimer = window.setTimeout(scheduleNext, Math.max(120, Math.round(dur * 950)));
    };
    this.bgmTimer = window.setTimeout(scheduleNext, 250);
  }

  stopChristmasBgm() {
    if (this.bgmTimer !== null) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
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

  playBossSkill() {
    this.playTone(120, 34, 0.72, 'sawtooth', 0.2);
    this.playTone(920, 260, 0.48, 'triangle', 0.14, 0.05);
  }

  playUnitSkill(effectType: SkillEffectType) {
    if (effectType === 'blizzard') {
      // Roaring arctic blizzard wind + crystalline frost chimes
      this.playTone(980, 210, 0.52, 'sawtooth', 0.12);
      this.playTone(1318.5, 2093, 0.44, 'sine', 0.14, 0.04);
      this.playTone(1567.98, 2637, 0.5, 'sine', 0.12, 0.12);
      this.playTone(140, 48, 0.65, 'triangle', 0.18, 0.08);
    } else if (effectType === 'chrono_overwind') {
      this.playTone(440, 880, 0.26, 'triangle', 0.14);
      this.playTone(880, 1760, 0.3, 'sine', 0.13, 0.06);
      this.playTone(1320, 660, 0.36, 'triangle', 0.12, 0.14);
    } else if (effectType === 'gift_bomb' || effectType === 'frost_line') {
      this.playTone(523.25, 1046.5, 0.22, 'sine', 0.13);
      this.playTone(220, 65, 0.36, 'triangle', 0.16, 0.08);
    } else if (effectType === 'so_tan_cosmic_rod') {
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
    } else if (effectType === 'white_dragon_sea_cleave') {
      // Deep White Dragon roar + crashing ocean-cleaving tidal wave + soaring silver dragon chimes
      this.playTone(92, 32, 0.92, 'triangle', 0.23);
      this.playTone(1180, 175, 0.56, 'sawtooth', 0.14);
      this.playTone(659.25, 1318.5, 0.48, 'sine', 0.15, 0.04);
      this.playTone(987.77, 1975.53, 0.5, 'sine', 0.14, 0.12);
      this.playTone(1318.5, 2637, 0.55, 'triangle', 0.12, 0.2);
      this.playTone(1760, 440, 0.42, 'sawtooth', 0.1, 0.28);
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
    } else if (effectType === 'dj_bass_drop') {
      this.playTone(110, 36, 0.55, 'triangle', 0.2);
      this.playTone(392, 587.33, 0.28, 'sine', 0.14, 0.03);
      this.playTone(587.33, 880, 0.32, 'triangle', 0.12, 0.1);
    } else if (effectType === 'fan_giant_tornado') {
      // Deep turbine spin-up + roaring cyclone wind + blue-core pulse
      this.playTone(95, 340, 0.55, 'sawtooth', 0.13);
      this.playTone(140, 52, 0.78, 'triangle', 0.21, 0.05);
      this.playTone(440, 880, 0.36, 'sine', 0.14, 0.08);
      this.playTone(680, 220, 0.45, 'sawtooth', 0.1, 0.18);
    } else if (effectType === 'fan_chain_tornado') {
      // Multi-stage roaring vortex chain + heavy turbine surge
      this.playTone(85, 420, 0.65, 'sawtooth', 0.14);
      this.playTone(120, 42, 0.9, 'triangle', 0.22, 0.04);
      this.playTone(523.25, 1046.5, 0.42, 'sine', 0.15, 0.08);
      this.playTone(659.25, 1318.5, 0.42, 'sine', 0.14, 0.18);
      this.playTone(880, 260, 0.5, 'sawtooth', 0.11, 0.26);
    } else if (effectType === 'glitch_mass_convert') {
      // Digital glitch warp sweep + chronal inversion pulse
      this.playTone(980, 190, 0.28, 'sawtooth', 0.13);
      this.playTone(320, 1480, 0.24, 'square', 0.09, 0.05);
      this.playTone(110, 48, 0.6, 'triangle', 0.2, 0.08);
      this.playTone(740, 1320, 0.34, 'sine', 0.12, 0.14);
    } else if (effectType === 'glitch_time_freeze') {
      // Deep temporal stasis drop + crystalline freeze resonance
      this.playTone(1320, 220, 0.48, 'sine', 0.15);
      this.playTone(880, 440, 0.42, 'triangle', 0.13, 0.04);
      this.playTone(1760, 880, 0.36, 'sine', 0.1, 0.12);
    } else if (effectType === 'glitch_ultimate_feedback') {
      // Overload glitch detonation + sub-bass dimensional collapse
      this.playTone(90, 32, 0.85, 'triangle', 0.24);
      this.playTone(1440, 140, 0.42, 'sawtooth', 0.15, 0.03);
      this.playTone(580, 1760, 0.3, 'square', 0.11, 0.09);
      this.playTone(1046.5, 2093, 0.44, 'sine', 0.14, 0.16);
    } else if (effectType === 'santa_summon_inferno') {
      // Crimson Santa bell chimes + deep celestial summon impact
      this.playTone(72, 28, 0.95, 'triangle', 0.25);
      this.playTone(1046.5, 2093, 0.42, 'sine', 0.15, 0.02);
      this.playTone(1318.5, 2637, 0.45, 'sine', 0.14, 0.1);
      this.playTone(1567.98, 3135.96, 0.52, 'triangle', 0.13, 0.18);
      this.playTone(620, 120, 0.55, 'sawtooth', 0.14, 0.22);
    } else if (effectType === 'santa_dimensional_slash') {
      // Sharp dimensional sky-tear screech + hellfire wrath slam
      this.playTone(1960, 140, 0.32, 'sawtooth', 0.16);
      this.playTone(420, 1680, 0.2, 'square', 0.1, 0.04);
      this.playTone(84, 30, 0.9, 'triangle', 0.24, 0.12);
      this.playTone(1240, 260, 0.48, 'sawtooth', 0.13, 0.16);
    } else if (
      effectType === 'nightmare_eclipse_nova' ||
      effectType === 'abyss_black_hole'
    ) {
      // Deep void collapse + crimson eclipse roar
      this.playTone(140, 28, 0.95, 'sawtooth', 0.18);
      this.playTone(62, 24, 1.1, 'triangle', 0.24, 0.04);
      this.playTone(880, 160, 0.52, 'sine', 0.14, 0.08);
      this.playTone(1320, 240, 0.45, 'sawtooth', 0.1, 0.16);
    } else if (
      effectType === 'blood_eclipse_beam' ||
      effectType === 'sovereign_domain_slash'
    ) {
      // Sovereign crimson sky-rending slash + sub-bass boom
      this.playTone(1760, 110, 0.38, 'sawtooth', 0.16);
      this.playTone(76, 26, 1.0, 'triangle', 0.25, 0.06);
      this.playTone(523.25, 196, 0.58, 'triangle', 0.15, 0.12);
      this.playTone(1046.5, 220, 0.44, 'square', 0.09, 0.18);
    } else if (effectType === 'shadow_chrono_eclipse') {
      // Haunted ticking resonance + temporal stop chime
      this.playTone(987.77, 196, 0.55, 'sine', 0.15);
      this.playTone(740, 370, 0.42, 'triangle', 0.14, 0.06);
      this.playTone(1480, 740, 0.36, 'triangle', 0.12, 0.14);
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
  private playNoiseBurst(
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    volume: number,
    delay = 0,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(Math.max(40, freqStart), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.03, duration * 0.18));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.04);
  }

  playRiftRumble() {
    // Low tectonic groan rising as the sky darkens and hairline fractures form
    this.playTone(44, 28, 2.2, 'sawtooth', 0.055);
    this.playTone(58, 36, 2.4, 'triangle', 0.11);
    this.playNoiseBurst(2.2, 'lowpass', 180, 420, 1.5, 0.11);
    // Faint first glass hairline tick
    this.playNoiseBurst(0.09, 'highpass', 3200, 1900, 3.0, 0.05, 0.72);
    this.playTone(2150, 980, 0.08, 'triangle', 0.025, 0.72);
  }

  playRiftCrack() {
    // Violent crystalline reality-shatter crack + tearing dimensional void
    this.playTone(110, 26, 1.85, 'sawtooth', 0.14);
    this.playTone(55, 22, 2.2, 'triangle', 0.22);
    // Sharp shattering glass/ice crack transients
    this.playNoiseBurst(0.24, 'bandpass', 4200, 1200, 2.4, 0.18, 0.0);
    this.playNoiseBurst(0.16, 'highpass', 5000, 2400, 1.8, 0.14, 0.05);
    this.playNoiseBurst(0.32, 'bandpass', 2800, 620, 2.2, 0.15, 0.14);
    this.playNoiseBurst(0.22, 'highpass', 3600, 1400, 2.5, 0.12, 0.28);
    // Descending electric glass tears
    this.playTone(1680, 195, 0.34, 'sawtooth', 0.055, 0.02);
    this.playTone(2240, 310, 0.28, 'square', 0.032, 0.09);
    this.playTone(1120, 130, 0.62, 'triangle', 0.06, 0.22);
    // Sustained tearing air whoosh / void suction
    this.playNoiseBurst(1.9, 'bandpass', 650, 180, 1.1, 0.14, 0.1);
  }

  playCrackBranch() {
    // Secondary crisp fracture snap as the entity grabs & widens the tear
    this.playNoiseBurst(0.18, 'bandpass', 3400, 950, 2.6, 0.13);
    this.playNoiseBurst(0.35, 'lowpass', 360, 110, 1.4, 0.12, 0.04);
    this.playTone(1380, 240, 0.22, 'sawtooth', 0.042);
    this.playTone(88, 34, 0.65, 'triangle', 0.15, 0.02);
  }

  playShadowFootstep(heavy = false) {
    // Heavy echoing thud as the shadow entity steps out of the rift
    const vol = heavy ? 0.2 : 0.15;
    this.playTone(heavy ? 68 : 78, 26, 0.38, 'triangle', vol);
    this.playNoiseBurst(0.26, 'lowpass', 260, 75, 1.2, heavy ? 0.16 : 0.12);
    this.playNoiseBurst(0.12, 'bandpass', 1400, 620, 2.5, 0.045, 0.03);
  }

  playShadowReveal() {
    // Deep sub-bass drop + eerie resonant harmonic drone + otherworldly breath growl
    this.playTone(82, 24, 2.6, 'sine', 0.24);
    this.playTone(124, 38, 2.2, 'sawtooth', 0.085, 0.02);
    this.playTone(55, 29, 2.9, 'triangle', 0.18, 0.04);
    // Low guttural distorted-feeling filtered wind growl
    this.playNoiseBurst(2.1, 'bandpass', 280, 110, 3.2, 0.16, 0.05);
    this.playNoiseBurst(1.4, 'bandpass', 920, 360, 4.0, 0.06, 0.18);
    // Chilling dissonant crystalline overtones when the eyes ignite
    this.playTone(587.33, 554.37, 2.2, 'sine', 0.038, 0.12);
    this.playTone(880, 830.6, 1.9, 'sine', 0.026, 0.26);
    this.playTone(1760, 1318.5, 0.85, 'triangle', 0.022, 0.02);
  }

  playShadowHeartbeat() {
    // Slow heavy double-thump heartbeat synced to chest core pulse
    this.playTone(62, 28, 0.24, 'sine', 0.16, 0);
    this.playTone(54, 25, 0.3, 'sine', 0.12, 0.22);
  }
}

export const soundEngine = new SoundEngine();
