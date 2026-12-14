export type MusicTrack = 'silent' | 'title' | 'battle' | 'boss' | 'ghost' | 'victory';
export type MusicPace = 'calm' | 'focused' | 'intense';
export type MusicPacePref = 'auto' | MusicPace;
export type MusicTrackPref = 'auto' | Exclude<MusicTrack, 'silent'>;

const TRACK_TEMPO_MS: Record<Exclude<MusicTrack, 'silent'>, number> = {
  title: 255,
  battle: 230,
  boss: 192,
  ghost: 260,
  victory: 180,
};

interface TrackPattern {
  lead: number[];
  bass: number[];
  arp: number[];
}

// 64-step (4-bar A-A'-B-C turnaround) frequencies (Hz), 0 = rest
const TRACK_PATTERNS: Record<Exclude<MusicTrack, 'silent'>, TrackPattern> = {
  title: {
    lead: [
      // Bar 1 (Am)
      220, 0, 261.6, 329.6, 392, 0, 329.6, 261.6,
      293.7, 0, 349.2, 440, 392, 0, 329.6, 261.6,
      // Bar 2 (F -> G)
      349.2, 0, 440, 523.3, 493.9, 0, 392, 329.6,
      293.7, 329.6, 392, 0, 440, 0, 329.6, 0,
      // Bar 3 (C lift)
      523.3, 0, 493.9, 440, 392, 0, 440, 523.3,
      587.3, 0, 523.3, 493.9, 440, 392, 329.6, 0,
      // Bar 4 (Em -> E7 turnaround)
      349.2, 329.6, 293.7, 261.6, 293.7, 0, 329.6, 392,
      329.6, 293.7, 246.9, 0, 220, 0, 261.6, 329.6,
    ],
    bass: [
      110, 0, 110, 164.8, 130.8, 0, 130.8, 196,
      146.8, 0, 146.8, 220, 130.8, 0, 110, 0,
      87.3, 0, 130.8, 174.6, 98, 0, 146.8, 196,
      110, 0, 164.8, 0, 130.8, 0, 110, 0,
      130.8, 0, 196, 130.8, 146.8, 0, 220, 146.8,
      174.6, 0, 220, 174.6, 196, 0, 146.8, 0,
      87.3, 0, 130.8, 0, 98, 0, 146.8, 0,
      82.4, 0, 123.5, 0, 110, 0, 164.8, 0,
    ],
    arp: [
      220, 261.6, 329.6, 261.6, 261.6, 329.6, 392, 329.6,
      293.7, 349.2, 440, 349.2, 261.6, 329.6, 392, 329.6,
      174.6, 220, 261.6, 220, 196, 246.9, 293.7, 246.9,
      220, 261.6, 329.6, 261.6, 220, 261.6, 329.6, 0,
      261.6, 329.6, 392, 329.6, 293.7, 349.2, 440, 349.2,
      349.2, 440, 523.3, 440, 392, 493.9, 587.3, 493.9,
      174.6, 220, 261.6, 220, 196, 246.9, 293.7, 246.9,
      164.8, 207.7, 246.9, 207.7, 220, 261.6, 329.6, 0,
    ],
  },
  battle: {
    lead: [
      // Bar 1
      329.6, 392, 440, 0, 493.9, 440, 392, 329.6,
      293.7, 329.6, 392, 0, 440, 392, 329.6, 261.6,
      // Bar 2
      329.6, 392, 440, 523.3, 587.3, 0, 523.3, 493.9,
      440, 392, 329.6, 293.7, 329.6, 0, 392, 0,
      // Bar 3 (Bridge melody)
      523.3, 0, 523.3, 587.3, 659.3, 0, 587.3, 523.3,
      493.9, 0, 440, 493.9, 523.3, 493.9, 440, 392,
      // Bar 4 (Heroic turnaround)
      349.2, 440, 523.3, 0, 587.3, 523.3, 493.9, 440,
      392, 440, 493.9, 587.3, 659.3, 0, 493.9, 0,
    ],
    bass: [
      110, 0, 110, 164.8, 110, 0, 130.8, 146.8,
      98, 0, 98, 146.8, 110, 0, 130.8, 164.8,
      110, 0, 110, 164.8, 146.8, 0, 146.8, 196,
      130.8, 0, 110, 0, 98, 0, 164.8, 0,
      130.8, 130.8, 196, 130.8, 146.8, 146.8, 220, 146.8,
      98, 98, 146.8, 98, 110, 130.8, 164.8, 130.8,
      87.3, 87.3, 130.8, 174.6, 98, 98, 146.8, 196,
      123.5, 0, 164.8, 0, 110, 0, 164.8, 0,
    ],
    arp: [
      220, 0, 329.6, 0, 261.6, 0, 329.6, 0,
      196, 0, 293.7, 0, 220, 0, 329.6, 0,
      220, 261.6, 329.6, 0, 293.7, 349.2, 440, 0,
      261.6, 0, 220, 0, 246.9, 0, 329.6, 0,
      261.6, 329.6, 392, 329.6, 293.7, 349.2, 440, 349.2,
      246.9, 293.7, 392, 293.7, 220, 261.6, 329.6, 261.6,
      174.6, 220, 261.6, 220, 196, 246.9, 293.7, 246.9,
      246.9, 329.6, 392, 329.6, 220, 0, 329.6, 0,
    ],
  },
  boss: {
    lead: [
      // Bar 1
      440, 523.3, 587.3, 440, 659.3, 587.3, 523.3, 493.9,
      440, 493.9, 523.3, 587.3, 659.3, 698.5, 659.3, 587.3,
      // Bar 2
      698.5, 659.3, 587.3, 523.3, 587.3, 523.3, 493.9, 440,
      415.3, 440, 493.9, 523.3, 587.3, 0, 493.9, 0,
      // Bar 3 (Tension climb)
      440, 0, 440, 523.3, 659.3, 0, 659.3, 698.5,
      784, 0, 698.5, 659.3, 587.3, 659.3, 698.5, 0,
      // Bar 4 (Climax descent)
      880, 0, 784, 698.5, 659.3, 587.3, 523.3, 493.9,
      440, 493.9, 523.3, 493.9, 440, 0, 415.3, 0,
    ],
    bass: [
      110, 110, 146.8, 110, 130.8, 130.8, 164.8, 130.8,
      98, 98, 130.8, 98, 110, 146.8, 164.8, 196,
      87.3, 87.3, 130.8, 87.3, 98, 98, 146.8, 98,
      103.8, 103.8, 164.8, 103.8, 110, 0, 123.5, 0,
      110, 110, 220, 110, 130.8, 130.8, 261.6, 130.8,
      146.8, 146.8, 293.7, 146.8, 130.8, 130.8, 196, 130.8,
      174.6, 174.6, 220, 174.6, 164.8, 164.8, 196, 164.8,
      146.8, 146.8, 130.8, 123.5, 110, 0, 103.8, 0,
    ],
    arp: [
      220, 329.6, 440, 329.6, 261.6, 392, 523.3, 392,
      196, 293.7, 392, 293.7, 220, 329.6, 440, 329.6,
      174.6, 261.6, 349.2, 261.6, 196, 293.7, 392, 293.7,
      207.7, 329.6, 415.3, 329.6, 220, 0, 246.9, 0,
      220, 261.6, 329.6, 440, 261.6, 329.6, 392, 523.3,
      293.7, 349.2, 440, 587.3, 261.6, 329.6, 392, 523.3,
      349.2, 440, 523.3, 440, 329.6, 392, 493.9, 392,
      293.7, 349.2, 261.6, 246.9, 220, 0, 207.7, 0,
    ],
  },
  ghost: {
    lead: [
      261.6, 0, 311.1, 0, 392, 0, 311.1, 0,
      246.9, 0, 293.7, 0, 349.2, 0, 293.7, 0,
      233.1, 0, 293.7, 0, 349.2, 0, 293.7, 0,
      220, 0, 261.6, 0, 329.6, 0, 0, 0,
      392, 0, 466.2, 0, 523.3, 0, 466.2, 0,
      392, 0, 349.2, 0, 311.1, 0, 293.7, 0,
      261.6, 0, 311.1, 0, 392, 0, 349.2, 0,
      311.1, 0, 293.7, 0, 261.6, 0, 0, 0,
    ],
    bass: [
      98, 0, 0, 0, 116.5, 0, 0, 0,
      92.5, 0, 0, 0, 110, 0, 0, 0,
      87.3, 0, 0, 0, 98, 0, 0, 0,
      82.4, 0, 0, 0, 110, 0, 0, 0,
      130.8, 0, 0, 0, 146.8, 0, 0, 0,
      130.8, 0, 0, 0, 116.5, 0, 0, 0,
      98, 0, 0, 0, 110, 0, 0, 0,
      98, 0, 0, 0, 98, 0, 0, 0,
    ],
    arp: [
      196, 0, 261.6, 0, 233.1, 0, 311.1, 0,
      185, 0, 246.9, 0, 220, 0, 293.7, 0,
      174.6, 0, 233.1, 0, 196, 0, 293.7, 0,
      164.8, 0, 220, 0, 0, 0, 0, 0,
      261.6, 0, 392, 0, 293.7, 0, 466.2, 0,
      261.6, 0, 349.2, 0, 233.1, 0, 311.1, 0,
      196, 0, 261.6, 0, 220, 0, 293.7, 0,
      196, 0, 246.9, 0, 261.6, 0, 0, 0,
    ],
  },
  victory: {
    lead: [
      523.3, 659.3, 784, 1046.5, 784, 1046.5, 0, 880,
      784, 659.3, 587.3, 659.3, 784, 0, 1046.5, 0,
      880, 987.8, 1046.5, 0, 987.8, 880, 784, 659.3,
      587.3, 659.3, 784, 880, 784, 0, 659.3, 0,
      523.3, 659.3, 784, 880, 1046.5, 0, 1174.7, 1046.5,
      987.8, 880, 784, 659.3, 784, 0, 587.3, 0,
      659.3, 784, 880, 987.8, 1046.5, 0, 1318.5, 0,
      1046.5, 0, 784, 0, 1046.5, 0, 0, 0,
    ],
    bass: [
      130.8, 196, 261.6, 196, 130.8, 196, 261.6, 196,
      174.6, 220, 261.6, 220, 196, 246.9, 261.6, 0,
      174.6, 220, 261.6, 220, 164.8, 196, 261.6, 196,
      146.8, 196, 246.9, 196, 130.8, 196, 261.6, 0,
      130.8, 196, 261.6, 196, 174.6, 220, 261.6, 220,
      196, 246.9, 293.7, 246.9, 164.8, 196, 246.9, 0,
      174.6, 220, 261.6, 220, 196, 246.9, 293.7, 246.9,
      261.6, 0, 196, 0, 261.6, 0, 0, 0,
    ],
    arp: [
      261.6, 329.6, 392, 523.3, 261.6, 329.6, 392, 523.3,
      349.2, 440, 523.3, 440, 392, 493.9, 523.3, 0,
      349.2, 440, 523.3, 440, 329.6, 392, 523.3, 392,
      293.7, 392, 493.9, 392, 261.6, 329.6, 392, 0,
      261.6, 329.6, 392, 523.3, 349.2, 440, 523.3, 440,
      392, 493.9, 587.3, 493.9, 329.6, 392, 493.9, 0,
      349.2, 440, 523.3, 440, 392, 493.9, 587.3, 493.9,
      523.3, 0, 392, 0, 523.3, 0, 0, 0,
    ],
  },
};

class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicMuted = false;
  private musicGainScale = 0.24;
  private sfxGainScale = 1;
  private autoTrack: MusicTrack = 'silent';
  private currentTrack: MusicTrack = 'silent';
  private intensity: 0 | 1 | 2 = 0;
  private pace: MusicPace = 'calm';
  private musicPacePref: MusicPacePref = 'auto';
  private musicTrackPref: MusicTrackPref = 'auto';
  private energyBoostSteps = 0;
  private stepIdx = 0;
  private loopTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    try {
      this.muted = localStorage.getItem('dmr_muted') === '1';
      this.musicMuted = localStorage.getItem('dmr_music_muted') === '1';
      const savedVol = Number(localStorage.getItem('dmr_music_volume'));
      if (Number.isFinite(savedVol) && savedVol >= 0 && savedVol <= 1) {
        this.musicGainScale = savedVol;
      }
      const savedSfx = Number(localStorage.getItem('dmr_sfx_volume'));
      if (Number.isFinite(savedSfx) && savedSfx >= 0 && savedSfx <= 1) {
        this.sfxGainScale = savedSfx;
      }
      const savedPace = localStorage.getItem('dmr_music_pace_pref');
      if (
        savedPace === 'auto' ||
        savedPace === 'calm' ||
        savedPace === 'focused' ||
        savedPace === 'intense'
      ) {
        this.musicPacePref = savedPace;
      }
      const savedTrack = localStorage.getItem('dmr_music_track_pref');
      if (
        savedTrack === 'auto' ||
        savedTrack === 'title' ||
        savedTrack === 'battle' ||
        savedTrack === 'boss' ||
        savedTrack === 'ghost' ||
        savedTrack === 'victory'
      ) {
        this.musicTrackPref = savedTrack;
      }
    } catch {
      this.muted = false;
    }
  }

  public getMusicVolume(): number {
    return this.musicGainScale;
  }

  public setMusicVolume(val: number): void {
    const clamped = Math.max(0, Math.min(1, val));
    this.musicGainScale = clamped;
    try {
      localStorage.setItem('dmr_music_volume', String(clamped));
    } catch {
      // ignore
    }
  }

  public getSfxVolume(): number {
    return this.sfxGainScale;
  }

  public setSfxVolume(val: number): void {
    const clamped = Math.max(0, Math.min(1, val));
    this.sfxGainScale = clamped;
    try {
      localStorage.setItem('dmr_sfx_volume', String(clamped));
    } catch {
      // ignore
    }
  }

  public getMusicPacePref(): MusicPacePref {
    return this.musicPacePref;
  }

  public setMusicPacePref(pref: MusicPacePref): void {
    this.musicPacePref = pref;
    try {
      localStorage.setItem('dmr_music_pace_pref', pref);
    } catch {
      // ignore
    }
  }

  public getMusicTrackPref(): MusicTrackPref {
    return this.musicTrackPref;
  }

  public setMusicTrackPref(pref: MusicTrackPref): void {
    this.musicTrackPref = pref;
    try {
      localStorage.setItem('dmr_music_track_pref', pref);
    } catch {
      // ignore
    }
    this.setMusicTrack(this.autoTrack);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
    try {
      localStorage.setItem('dmr_muted', val ? '1' : '0');
    } catch {
      // ignore
    }
    if (val) {
      this.stopMusicLoop();
    } else if (this.currentTrack !== 'silent') {
      this.startMusicLoop(this.currentTrack);
    }
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public setMusicMuted(val: boolean): void {
    this.musicMuted = val;
    try {
      localStorage.setItem('dmr_music_muted', val ? '1' : '0');
    } catch {
      // ignore
    }
    if (val) {
      this.stopMusicLoop();
    } else if (!this.muted && this.currentTrack !== 'silent') {
      this.startMusicLoop(this.currentTrack);
    }
  }

  public setIntensity(level: 0 | 1 | 2): void {
    this.intensity = level;
  }

  public setPace(pace: MusicPace): void {
    this.pace = pace;
  }

  private getEffectivePace(): MusicPace {
    return this.musicPacePref === 'auto' ? this.pace : this.musicPacePref;
  }

  private boostEnergy(steps = 10): void {
    this.energyBoostSteps = Math.max(this.energyBoostSteps, steps);
  }

  public unlock(): void {
    const ctx = this.ensureCtx();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (!this.muted && !this.musicMuted && this.currentTrack !== 'silent' && !this.loopTimer) {
      this.startMusicLoop(this.currentTrack);
    }
  }

  public setMusicTrack(track: MusicTrack): void {
    this.autoTrack = track;
    const effectiveTrack: MusicTrack =
      track === 'silent'
        ? 'silent'
        : this.musicTrackPref === 'auto'
          ? track
          : this.musicTrackPref;
    if (this.currentTrack === effectiveTrack && this.loopTimer) return;
    this.currentTrack = effectiveTrack;
    this.stopMusicLoop();
    if (effectiveTrack !== 'silent' && !this.muted && !this.musicMuted) {
      this.startMusicLoop(effectiveTrack);
    }
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private stopMusicLoop(): void {
    if (this.loopTimer) {
      clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private getCurrentStepMs(track: Exclude<MusicTrack, 'silent'>): number {
    const base = TRACK_TEMPO_MS[track];
    const activePace = this.getEffectivePace();
    if ((track === 'ghost' || track === 'title') && this.musicPacePref === 'auto') {
      return base;
    }
    let factor = 1;
    if (activePace === 'calm') factor *= 1.08;
    else if (activePace === 'focused') factor *= 0.92;
    else if (activePace === 'intense') factor *= 0.84;

    if (this.intensity === 1) factor *= 0.96;
    else if (this.intensity === 2) factor *= 0.91;
    if (this.energyBoostSteps > 0) factor *= 0.96;
    return Math.max(150, Math.round(base * factor));
  }

  private startMusicLoop(track: Exclude<MusicTrack, 'silent'>): void {
    this.stopMusicLoop();
    this.stepIdx = 0;

    const tick = () => {
      if (this.muted || this.musicMuted || this.currentTrack !== track) {
        this.loopTimer = null;
        return;
      }

      const stepMs = this.getCurrentStepMs(track);
      const pattern = TRACK_PATTERNS[track];
      const ctx = this.ctx;

      if (ctx && ctx.state === 'running' && this.musicGainScale > 0.005) {
        const totalSteps = pattern.lead.length;
        const idx = this.stepIdx % totalSteps;
        const cycle = Math.floor(this.stepIdx / totalSteps);
        const bar = Math.floor(idx / 16);
        const boosted = this.energyBoostSteps > 0;
        const activeEnergy = this.intensity + (boosted ? 1 : 0);
        const activePace = this.getEffectivePace();

        const rawLead = pattern.lead[idx];
        const rawBass = pattern.bass[idx];
        const rawArp = pattern.arp[idx];

        const leadWave: OscillatorType =
          track === 'ghost' || (track === 'title' && activePace === 'calm')
            ? 'sine'
            : activePace === 'intense' && bar % 2 === 1
              ? 'square'
              : 'triangle';

        const bgScale = this.musicGainScale;

        if (rawLead > 0) {
          const leadGain =
            ((leadWave === 'square' ? 0.009 : 0.015) + (activeEnergy >= 2 ? 0.003 : 0)) * bgScale;
          this.playNote(rawLead, (stepMs / 1000) * 0.72, leadWave, leadGain, 0, undefined, true);

          // Soft harmonic counter-voice only on high energy
          if (activeEnergy >= 2 && idx % 4 === 0 && track !== 'ghost') {
            this.playNote(
              rawLead * 1.5,
              (stepMs / 1000) * 0.48,
              'sine',
              0.007 * bgScale,
              0.015,
              undefined,
              true,
            );
          }
        }

        if (rawBass > 0) {
          this.playNote(
            rawBass,
            (stepMs / 1000) * 0.82,
            'triangle',
            (activeEnergy >= 1 ? 0.024 : 0.02) * bgScale,
            0,
            undefined,
            true,
          );
        }

        if (rawArp > 0 && (activePace !== 'calm' || cycle % 2 === 1 || bar >= 1)) {
          const arpShift = activeEnergy >= 2 && bar >= 2 ? 1.5 : cycle % 2 === 1 ? 1.25 : 1.0;
          this.playNote(
            rawArp * arpShift,
            (stepMs / 1000) * 0.4,
            'sine',
            (activeEnergy >= 2 ? 0.01 : 0.008) * bgScale,
            0,
            undefined,
            true,
          );
        }

        // Gentle retro percussion: soft triangle kick + subtle low-gain shaker ticks
        if (track === 'battle' || track === 'boss' || track === 'victory') {
          if (idx % 8 === 0) {
            this.playNote(88, 0.05, 'triangle', 0.022 * bgScale, 0, 44, true);
          }
          const isTurnaroundFill =
            (bar === 1 || bar === 3) && idx % 16 >= 12 && activePace === 'intense';
          if (idx % 4 === 2 || isTurnaroundFill) {
            this.playNoiseHit(
              0.022,
              (isTurnaroundFill ? 0.008 : 0.0045) * bgScale,
              0,
              true,
            );
          }
        } else if (track === 'title' && idx % 8 === 4 && cycle >= 1) {
          this.playNoiseHit(0.018, 0.003 * bgScale, 0, true);
        }

        if (this.energyBoostSteps > 0) this.energyBoostSteps--;
        this.stepIdx++;
      }

      this.loopTimer = setTimeout(tick, stepMs);
    };

    this.loopTimer = setTimeout(tick, 10);
  }

  private playNote(
    freq: number,
    dur: number,
    type: OscillatorType,
    gainVal: number,
    delay = 0,
    endFreq?: number,
    isBgm = false,
  ): void {
    if (this.muted) return;
    const finalGain = isBgm ? gainVal : gainVal * this.sfxGainScale;
    if (finalGain <= 0.0004) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(finalGain, now);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  private playNoiseHit(dur: number, gainVal: number, delay = 0, isBgm = false): void {
    if (this.muted) return;
    const finalGain = isBgm ? gainVal : gainVal * this.sfxGainScale;
    if (finalGain <= 0.0004) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const sampleRate = ctx.sampleRate;
    const frameCount = Math.max(1, Math.floor(sampleRate * dur));
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frameCount);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    const gain = ctx.createGain();
    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(finalGain, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  }

  // SYNCHRONIZED SFX CUES
  public tap(): void {
    this.playNote(560, 0.045, 'square', 0.04);
  }

  public roleGuide(): void {
    this.playNote(440, 0.08, 'triangle', 0.055, 0);
    this.playNote(659.3, 0.12, 'triangle', 0.055, 0.07);
  }

  public minerLock(): void {
    this.boostEnergy(8);
    this.playNote(392, 0.07, 'square', 0.055, 0);
    this.playNote(523.3, 0.09, 'square', 0.055, 0.06);
    this.playNote(784, 0.14, 'triangle', 0.065, 0.12);
  }

  public engineerForge(): void {
    this.boostEnergy(10);
    this.playNote(293.7, 0.08, 'sawtooth', 0.05, 0);
    this.playNote(587.3, 0.11, 'square', 0.06, 0.07);
    this.playNote(880, 0.16, 'triangle', 0.07, 0.14);
  }

  public projectileLaunch(crit = false): void {
    this.playNote(320, 0.22, 'triangle', 0.07, 0, crit ? 1280 : 940);
    this.playNoiseHit(0.14, 0.035, 0.02);
  }

  public impact(crit = false): void {
    this.boostEnergy(crit ? 14 : 10);
    this.projectileLaunch(crit);
    this.playNote(crit ? 150 : 210, 0.14, 'sawtooth', 0.09, 0.18, 55);
    this.playNoiseHit(crit ? 0.22 : 0.14, crit ? 0.08 : 0.05, 0.18);
    if (crit) {
      this.playNote(784, 0.15, 'square', 0.06, 0.22);
      this.playNote(1046.5, 0.18, 'square', 0.06, 0.28);
    }
  }

  public counterattack(): void {
    this.boostEnergy(8);
    this.playNote(175, 0.16, 'sawtooth', 0.09, 0, 72);
    this.playNoiseHit(0.18, 0.06, 0.05);
    this.playNote(115, 0.24, 'sawtooth', 0.09, 0.12, 58);
  }

  public shieldBlock(): void {
    this.playNote(620, 0.08, 'triangle', 0.07, 0);
    this.playNote(920, 0.15, 'square', 0.06, 0.05);
  }

  public healPulse(): void {
    this.playNote(523.3, 0.09, 'sine', 0.07, 0);
    this.playNote(659.3, 0.09, 'sine', 0.07, 0.08);
    this.playNote(784, 0.14, 'sine', 0.07, 0.16);
  }

  public monsterDissolve(): void {
    this.boostEnergy(16);
    this.playNote(240, 0.24, 'sawtooth', 0.08, 0, 48);
    this.playNoiseHit(0.32, 0.07, 0.04);
    this.marchSteps();
  }

  public marchSteps(): void {
    [0.32, 0.5, 0.68, 0.86].forEach((d, idx) => {
      this.playNoiseHit(0.05, 0.045, d);
      this.playNote(idx % 2 === 0 ? 160 : 195, 0.05, 'triangle', 0.04, d);
    });
  }

  public ghost(): void {
    this.playNote(380, 0.22, 'sine', 0.075, 0, 210);
    this.playNote(260, 0.34, 'sine', 0.07, 0.16, 140);
  }

  public victory(): void {
    this.boostEnergy(16);
    const notes = [523.3, 659.3, 784, 1046.5, 1318.5];
    notes.forEach((n, idx) => this.playNote(n, 0.16, 'square', 0.065, idx * 0.1));
  }

  public scoutPulse(): void {
    this.playNote(660, 0.07, 'sine', 0.06, 0);
    this.playNote(990, 0.09, 'sine', 0.06, 0.06);
    this.playNote(1320, 0.14, 'triangle', 0.05, 0.12);
  }

  public rallyCry(): void {
    this.boostEnergy(12);
    this.playNote(392, 0.08, 'square', 0.055, 0);
    this.playNote(523.3, 0.09, 'square', 0.055, 0.07);
    this.playNote(659.3, 0.12, 'triangle', 0.065, 0.14);
    this.playNote(784, 0.18, 'triangle', 0.065, 0.21);
  }

  public debugUnlock(): void {
    this.playNote(440, 0.06, 'square', 0.05, 0);
    this.playNote(880, 0.12, 'square', 0.05, 0.06);
  }
}

export const soundFX = new RetroSoundEngine();
