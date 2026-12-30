import { ChapterMeta } from '@shared/chapters';

const MOOD_CHORDS: Record<ChapterMeta['musicMood'], number[][]> = {
  village: [
    [261.63, 329.63, 392.0, 493.88],
    [220.0, 261.63, 329.63, 392.0],
    [174.61, 220.0, 261.63, 349.23],
    [196.0, 246.94, 293.66, 392.0],
  ],
  river: [
    [293.66, 349.23, 440.0, 523.25],
    [233.08, 293.66, 349.23, 440.0],
    [261.63, 329.63, 392.0, 523.25],
    [220.0, 261.63, 329.63, 440.0],
  ],
  forest: [
    [196.0, 246.94, 329.63, 392.0],
    [164.81, 196.0, 246.94, 329.63],
    [220.0, 261.63, 329.63, 440.0],
    [174.61, 220.0, 261.63, 349.23],
  ],
  mountain: [
    [220.0, 293.66, 329.63, 440.0],
    [174.61, 261.63, 329.63, 440.0],
    [196.0, 246.94, 293.66, 392.0],
    [164.81, 246.94, 329.63, 392.0],
  ],
  ocean: [
    [246.94, 311.13, 369.99, 493.88],
    [207.65, 246.94, 311.13, 392.0],
    [220.0, 277.18, 329.63, 440.0],
    [185.0, 246.94, 293.66, 369.99],
  ],
  heartlight: [
    [261.63, 329.63, 392.0, 523.25],
    [196.0, 246.94, 329.63, 493.88],
    [220.0, 261.63, 349.23, 523.25],
    [174.61, 261.63, 329.63, 493.88],
  ],
  house: [
    [261.63, 329.63, 392.0, 493.88],
    [174.61, 220.0, 261.63, 392.0],
    [220.0, 261.63, 329.63, 493.88],
    [196.0, 246.94, 293.66, 392.0],
  ],
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private musicVol = 0.5;
  private sfxVol = 0.7;
  private ambientVol = 0.45;
  private mood: ChapterMeta['musicMood'] = 'village';
  private chordIndex = 0;
  private musicTimer: number | null = null;
  private lastStepTime = 0;
  private unlocked = false;

  public unlock(): void {
    if (this.unlocked) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVol * 0.22;
      this.sfxGain.gain.value = this.sfxVol * 0.35;
      this.ambientGain.gain.value = this.ambientVol * 0.14;
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.ambientGain.connect(this.ctx.destination);

      this.startWindAmbience();
      this.startMusicLoop();
      this.unlocked = true;
    } catch {
      // Audio unavailable
    }
  }

  public setVolumes(music: number, sfx: number, ambient: number): void {
    this.musicVol = music;
    this.sfxVol = sfx;
    this.ambientVol = ambient;
    if (this.musicGain) this.musicGain.gain.value = music * 0.22;
    if (this.sfxGain) this.sfxGain.gain.value = sfx * 0.35;
    if (this.ambientGain) this.ambientGain.gain.value = ambient * 0.14;
  }

  public getVolumes(): { music: number; sfx: number; ambient: number } {
    return { music: this.musicVol, sfx: this.sfxVol, ambient: this.ambientVol };
  }

  public setMood(mood: ChapterMeta['musicMood']): void {
    this.mood = mood;
    if (this.windFilter && this.ctx) {
      const freq = mood === 'mountain' ? 680 : mood === 'house' ? 190 : 340;
      this.windFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.8);
    }
  }

  private startWindAmbience(): void {
    if (!this.ctx || !this.ambientGain) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.6;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    this.windFilter = filter;

    noise.connect(filter);
    filter.connect(this.ambientGain);
    noise.start();
  }

  private startMusicLoop(): void {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    this.playChord();
    this.musicTimer = window.setInterval(() => {
      if (this.ctx && this.ctx.state === 'running') {
        this.playChord();
      }
    }, 3600);
  }

  private playChord(): void {
    if (!this.ctx || !this.musicGain) return;
    const chords = MOOD_CHORDS[this.mood];
    const chord = chords[this.chordIndex % chords.length];
    this.chordIndex++;
    const now = this.ctx.currentTime;

    chord.forEach((freq, i) => {
      if (!this.ctx || !this.musicGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      const start = now + i * 0.16;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.22 : 0.11, start + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 3.4);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(start);
      osc.stop(start + 3.5);
    });
  }

  public playFootstep(onIce = false): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = performance.now();
    if (now - this.lastStepTime < 260) return;
    this.lastStepTime = now;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = onIce ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(onIce ? 520 : 180 + Math.random() * 40, t);
    osc.frequency.exponentialRampToValueAtTime(onIce ? 190 : 75, t + 0.08);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  public playJump(): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.14);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  public playLand(): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  public playChirp(female = false): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const base = female ? 660 : 510;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.42, t + 0.09);
    osc.frequency.exponentialRampToValueAtTime(base * 1.15, t + 0.18);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  public playCrystalChime(): void {
    if (!this.ctx || !this.sfxGain) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const t = this.ctx.currentTime;
    notes.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const st = t + i * 0.08;
      g.gain.setValueAtTime(0.22, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.9);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(st);
      osc.stop(st + 0.95);
    });
  }

  public playDoorSound(open: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(open ? 130 : 185, t);
    osc.frequency.exponentialRampToValueAtTime(open ? 210 : 95, t + 0.16);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  public playSplash(): void {
    if (!this.ctx || !this.sfxGain) return;
    const len = Math.floor(this.ctx.sampleRate * 0.28);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 650;
    const g = this.ctx.createGain();
    g.gain.value = 0.26;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  public playSuccessChord(): void {
    if (!this.ctx || !this.sfxGain) return;
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    const t = this.ctx.currentTime;
    notes.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const st = t + i * 0.09;
      g.gain.setValueAtTime(0.18, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 1.4);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(st);
      osc.stop(st + 1.5);
    });
  }

  public dispose(): void {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    if (this.ctx) this.ctx.close().catch(() => {});
  }
}
