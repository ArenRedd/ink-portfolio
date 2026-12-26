// Soft fountain-pen-on-paper scratch synthesizer using Web Audio API.
// Strictly off by default, follows pen speed, and silences when lifted or tab is hidden.
export class PenScratchAudio {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private bandFilter: BiquadFilterNode | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private enabled = false;
  private disposed = false;

  constructor() {
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.silenceImmediate();
    }
  };

  private ensureGraph(): boolean {
    if (this.disposed) return false;
    if (this.ctx && this.gainNode && this.bandFilter) return true;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      // 2-second soft white/pinkish grain noise buffer
      const length = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // Blend white with lightly smoothed texture so it sounds like cotton paper fiber
        b0 = 0.72 * b0 + white * 0.28;
        b1 = 0.45 * b1 + white * 0.55;
        data[i] = (b1 * 0.7 + b0 * 0.3) * 0.85;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 720;
      highpass.Q.value = 0.7;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 2100;
      bandpass.Q.value = 1.5;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(highpass);
      highpass.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.ctx = ctx;
      this.sourceNode = source;
      this.bandFilter = bandpass;
      this.gainNode = gain;
      return true;
    } catch {
      return false;
    }
  }

  public setEnabled(next: boolean): boolean {
    this.enabled = next;
    if (!next) {
      this.silenceImmediate();
      return false;
    }
    if (!this.ensureGraph()) {
      this.enabled = false;
      return false;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore browser autoplay rejection if not triggered by gesture
      });
    }
    return true;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public silenceImmediate(): void {
    const ctx = this.ctx;
    const gain = this.gainNode;
    if (!ctx || !gain) return;
    try {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.025);
    } catch {
      // Ignore audio scheduling errors during teardown
    }
  }

  public update(speedPxPerSec: number, isWriting: boolean): void {
    if (!this.enabled || document.hidden || !isWriting) {
      this.silenceImmediate();
      return;
    }
    const ctx = this.ctx;
    const gain = this.gainNode;
    const band = this.bandFilter;
    if (!ctx || !gain || !band) return;

    if (ctx.state === 'suspended') {
      // Stay silent until resumed cleanly
      return;
    }

    // Ignore micro-jitter while keeping gentle nib drag audible
    const clampedSpeed = Math.max(0, speedPxPerSec);
    if (clampedSpeed < 12) {
      this.silenceImmediate();
      return;
    }

    const norm = Math.min(1, (clampedSpeed - 12) / 680);
    const shaped = Math.pow(norm, 0.72);
    const targetGain = 0.008 + shaped * 0.044;
    const targetFreq = 1850 + shaped * 1450;
    const now = ctx.currentTime;

    try {
      gain.gain.setTargetAtTime(targetGain, now, 0.032);
      band.frequency.setTargetAtTime(targetFreq, now, 0.04);
    } catch {
      // Ignore audio scheduling errors
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.enabled = false;
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    try {
      this.sourceNode?.stop();
    } catch {
      // Ignore if already stopped
    }
    try {
      this.ctx?.close();
    } catch {
      // Ignore close errors
    }
    this.sourceNode = null;
    this.bandFilter = null;
    this.gainNode = null;
    this.ctx = null;
  }
}
