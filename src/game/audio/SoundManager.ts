export type BgmTrack = 'homestead' | 'meadow' | 'woods' | 'crag' | 'boss';

interface TrackPattern {
  notes: number[];
  stepMs: number;
  wave: OscillatorType;
  volume: number;
  bassNotes?: number[];
}

const TRACKS: Record<BgmTrack, TrackPattern> = {
  // Warm cozy Homestead melody (pentatonic C major)
  homestead: {
    notes: [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 440.0, 523.25],
    stepMs: 520,
    wave: 'sine',
    volume: 0.032,
    bassNotes: [261.63, 0, 196.0, 0, 220.0, 0, 196.0, 0],
  },
  // Cheerful Meadow exploration (G major)
  meadow: {
    notes: [392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0, 392.0],
    stepMs: 390,
    wave: 'triangle',
    volume: 0.026,
    bassNotes: [196.0, 0, 196.0, 0, 220.0, 0, 146.83, 0],
  },
  // Mysterious Mossy Woods (D minor)
  woods: {
    notes: [293.66, 349.23, 440.0, 466.16, 440.0, 349.23, 329.63, 293.66],
    stepMs: 440,
    wave: 'sine',
    volume: 0.028,
    bassNotes: [146.83, 0, 174.61, 0, 146.83, 0, 130.81, 0],
  },
  // Tense Iron Crag Ruins (E minor / Phrygian)
  crag: {
    notes: [329.63, 349.23, 493.88, 392.0, 329.63, 293.66, 261.63, 293.66],
    stepMs: 410,
    wave: 'triangle',
    volume: 0.024,
    bassNotes: [164.81, 164.81, 0, 196.0, 164.81, 0, 146.83, 0],
  },
  // Urgent Boss Theme
  boss: {
    notes: [440.0, 523.25, 440.0, 587.33, 659.25, 587.33, 523.25, 493.88],
    stepMs: 240,
    wave: 'sawtooth',
    volume: 0.02,
    bassNotes: [110.0, 110.0, 130.81, 146.83, 164.81, 146.83, 130.81, 123.47],
  },
};

class SoundManager {
  private ctx: AudioContext | null = null;
  public muted = false;
  public bgmEnabled = true;

  private currentTrack: BgmTrack = 'homestead';
  private paused = false;
  private stepIdx = 0;
  private bgmTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlockFromGesture(): void {
    const ctx = this.ensureContext();
    if (ctx && this.bgmEnabled && this.bgmTimer === null && !this.paused) {
      this.startBgmLoop();
    }
  }

  public setBgmTrack(track: BgmTrack): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.stepIdx = 0;
    if (this.bgmTimer !== null) {
      this.stopBgmLoop();
      if (this.bgmEnabled && !this.muted && !this.paused) {
        this.startBgmLoop();
      }
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.stopBgmLoop();
    } else if (this.bgmEnabled && !this.muted && this.ctx) {
      this.startBgmLoop();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopBgmLoop();
    } else if (this.bgmEnabled && !this.paused) {
      this.ensureContext();
      this.startBgmLoop();
    }
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (!enabled) {
      this.stopBgmLoop();
    } else if (!this.muted && !this.paused) {
      this.ensureContext();
      this.startBgmLoop();
    }
  }

  private startBgmLoop(): void {
    if (typeof window === 'undefined' || this.bgmTimer !== null) return;
    const pattern = TRACKS[this.currentTrack];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmEnabled || this.paused) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;

      const pat = TRACKS[this.currentTrack];
      const idx = this.stepIdx % pat.notes.length;
      const freq = pat.notes[idx];
      if (freq > 0) {
        this.playBgmNote(ctx, freq, (pat.stepMs / 1000) * 0.85, pat.wave, pat.volume);
      }
      const bass = pat.bassNotes?.[idx] ?? 0;
      if (bass > 0) {
        this.playBgmNote(ctx, bass, (pat.stepMs / 1000) * 0.9, 'triangle', pat.volume * 0.7);
      }
      this.stepIdx += 1;
    }, pattern.stepMs);
  }

  private stopBgmLoop(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private playBgmNote(
    ctx: AudioContext,
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
  ): void {
    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, start);

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delaySec = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + durationSec);

    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec);
  }

  public playSlash(): void {
    this.tone(420, 140, 0.09, 'triangle', 0.09);
  }

  public playHit(): void {
    this.tone(210, 75, 0.1, 'sawtooth', 0.09);
  }

  public playBossSlam(): void {
    this.tone(140, 42, 0.28, 'sawtooth', 0.12);
    this.tone(95, 36, 0.34, 'triangle', 0.1, 0.05);
  }

  public playHurt(): void {
    this.tone(160, 65, 0.16, 'square', 0.1);
  }

  public playDash(): void {
    this.tone(280, 520, 0.08, 'sine', 0.06);
  }

  public playPickup(): void {
    this.tone(540, 820, 0.07, 'triangle', 0.07);
    this.tone(760, 1080, 0.08, 'triangle', 0.06, 0.05);
  }

  public playPlant(): void {
    this.tone(260, 340, 0.08, 'sine', 0.07);
  }

  public playWater(): void {
    this.tone(460, 320, 0.11, 'sine', 0.06);
    this.tone(540, 390, 0.09, 'sine', 0.05, 0.06);
  }

  public playHarvest(): void {
    this.tone(440, 660, 0.08, 'triangle', 0.07);
    this.tone(660, 880, 0.1, 'triangle', 0.07, 0.06);
  }

  public playCraft(): void {
    this.tone(330, 440, 0.08, 'square', 0.06);
    this.tone(520, 680, 0.11, 'triangle', 0.08, 0.07);
  }

  public playHeal(): void {
    this.tone(400, 600, 0.12, 'sine', 0.08);
    this.tone(600, 840, 0.14, 'sine', 0.07, 0.09);
  }

  public playLevelUp(): void {
    this.tone(440, 554, 0.1, 'triangle', 0.09, 0);
    this.tone(554, 659, 0.1, 'triangle', 0.09, 0.1);
    this.tone(659, 880, 0.22, 'triangle', 0.1, 0.2);
  }

  public playDeath(): void {
    this.tone(240, 90, 0.28, 'sawtooth', 0.1);
  }
}

export const soundManager = new SoundManager();
