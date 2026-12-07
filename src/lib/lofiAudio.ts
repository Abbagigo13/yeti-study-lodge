// Pure Web Audio API Lo-Fi Ambient Synth (Warm Brown-Noise Rain + Soft Electric Piano Chords)
// Zero external MP3 dependencies; AudioContext is lazily created only on user interaction.

class LofiSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private chordTimer: number | null = null;
  private isPlaying = false;
  private stepIndex = 0;
  private volume = 0.65; // 0.0 to 1.0 user slider

  // Warm jazzy alpine lo-fi progression: Dm9 -> G13 -> Cmaj9 -> A7sus4
  private readonly chordProgression: number[][] = [
    [293.66, 349.23, 440.0, 523.25, 659.25], // Dm9
    [196.0, 329.63, 392.0, 440.0, 587.33],  // G13
    [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
    [220.0, 293.66, 392.0, 493.88],          // A7sus4/add9
  ];

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  private getTargetMasterGain(): number {
    return Math.max(0.0001, Math.min(0.85, this.volume * 0.65));
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    if (this.ctx && this.masterGain && this.isPlaying) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(this.getTargetMasterGain(), now + 0.08);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public async start(): Promise<boolean> {
    if (this.isPlaying) return true;

    try {
      const ctx = this.ensureContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(this.getTargetMasterGain(), now + 0.65);
      master.connect(ctx.destination);
      this.masterGain = master;

      this.startBrownNoiseRain(ctx, master);
      this.isPlaying = true;
      this.stepIndex = 0;
      this.playNextChord();

      this.chordTimer = window.setInterval(() => {
        if (this.isPlaying) {
          this.playNextChord();
        }
      }, 3600);

      return true;
    } catch {
      return false;
    }
  }

  public stop(): void {
    if (!this.isPlaying) return;
    this.isPlaying = false;

    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.3);

      const rainToStop = this.rainSource;
      this.rainSource = null;

      window.setTimeout(() => {
        try {
          rainToStop?.stop();
          rainToStop?.disconnect();
        } catch {
          // Ignore already-stopped nodes
        }
      }, 340);
    }
  }

  public toggle(): Promise<boolean> | boolean {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    return this.start();
  }

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  private startBrownNoiseRain(ctx: AudioContext, destination: AudioNode): void {
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const output = buffer.getChannelData(channel);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        output[i] = lastOut * 2.8;
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const lowPass = ctx.createBiquadFilter();
    lowPass.type = 'lowpass';
    lowPass.frequency.setValueAtTime(520, ctx.currentTime);

    const highPass = ctx.createBiquadFilter();
    highPass.type = 'highpass';
    highPass.frequency.setValueAtTime(95, ctx.currentTime);

    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(0.24, ctx.currentTime);

    source.connect(highPass);
    highPass.connect(lowPass);
    lowPass.connect(rainGain);
    rainGain.connect(destination);

    source.start();
    this.rainSource = source;
  }

  private playNextChord(): void {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return;
    const ctx = this.ctx;
    const chord = this.chordProgression[this.stepIndex % this.chordProgression.length];
    this.stepIndex += 1;

    const now = ctx.currentTime;
    const chordDuration = 3.4;

    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const noteStart = now + idx * 0.028;

      const oscWarm = ctx.createOscillator();
      oscWarm.type = 'triangle';
      oscWarm.frequency.setValueAtTime(freq, noteStart);
      oscWarm.detune.setValueAtTime((Math.random() - 0.5) * 6, noteStart);

      const oscSub = ctx.createOscillator();
      oscSub.type = 'sine';
      oscSub.frequency.setValueAtTime(freq, noteStart);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, noteStart);
      filter.frequency.exponentialRampToValueAtTime(420, noteStart + chordDuration);

      const env = ctx.createGain();
      const peakGain = 0.055 / Math.sqrt(chord.length);
      env.gain.setValueAtTime(0.0001, noteStart);
      env.gain.linearRampToValueAtTime(peakGain, noteStart + 0.08);
      env.gain.exponentialRampToValueAtTime(peakGain * 0.45, noteStart + 1.4);
      env.gain.exponentialRampToValueAtTime(0.0001, noteStart + chordDuration);

      oscWarm.connect(filter);
      oscSub.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);

      oscWarm.start(noteStart);
      oscSub.start(noteStart);
      oscWarm.stop(noteStart + chordDuration + 0.05);
      oscSub.stop(noteStart + chordDuration + 0.05);
    });
  }
}

export const lofiAudio = new LofiSynthEngine();
