/**
 * Fully synthesized audio: no samples, no downloads. One AudioContext,
 * a master gain for muting, and a feedback-delay "reverb" send bus.
 * Created lazily on the first user gesture (autoplay policy).
 */
export class SoundManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private echo!: GainNode;
  private noiseBuf!: AudioBuffer;
  private muted: boolean;
  private combo = 0;
  private ambientOn = false;

  constructor(muted: boolean) {
    this.muted = muted;
    const unlock = () => {
      this.ensure();
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
  }

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return null;
      }
      const ctx = this.ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(ctx.destination);

      // fake reverb: feedback delay send
      const delay = ctx.createDelay(1);
      delay.delayTime.value = 0.19;
      const fb = ctx.createGain();
      fb.gain.value = 0.34;
      const wet = ctx.createGain();
      wet.gain.value = 0.4;
      delay.connect(fb).connect(delay);
      delay.connect(wet).connect(this.master);
      this.echo = ctx.createGain();
      this.echo.connect(delay);

      const len = Math.floor(ctx.sampleRate * 0.2);
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;

      this.startAmbient();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.ctx) this.master.gain.value = m ? 0 : 0.9;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private tone(opts: {
    type?: OscillatorType;
    from: number;
    to?: number;
    dur: number;
    vol?: number;
    when?: number;
    echo?: boolean;
  }): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + (opts.when ?? 0);
    const osc = ctx.createOscillator();
    osc.type = opts.type ?? 'triangle';
    osc.frequency.setValueAtTime(opts.from, t0);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + opts.dur);
    const g = ctx.createGain();
    const vol = opts.vol ?? 0.2;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + opts.dur);
    osc.connect(g).connect(this.master);
    if (opts.echo) g.connect(this.echo);
    osc.start(t0);
    osc.stop(t0 + opts.dur + 0.05);
  }

  private click(vol: number, when = 0): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600;
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t0);
    src.stop(t0 + 0.06);
  }

  /** paint pop; pitch climbs with the current combo for a little arpeggio */
  pop(): void {
    this.combo = Math.min(this.combo + 1, 14);
    const base = 392 * Math.pow(2, (this.combo - 1) / 12);
    this.tone({ from: base * 0.82, to: base * 1.35, dur: 0.13, vol: 0.22 });
    this.click(0.1);
  }

  resetCombo(): void {
    this.combo = 0;
  }

  wrong(): void {
    this.resetCombo();
    this.tone({ type: 'sine', from: 170, to: 120, dur: 0.12, vol: 0.12 });
  }

  entryDone(): void {
    this.tone({ from: 523.25, dur: 0.28, vol: 0.16, echo: true });
    this.tone({ from: 659.25, dur: 0.3, vol: 0.14, when: 0.07, echo: true });
  }

  layerDone(): void {
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, i) => this.tone({ from: f, dur: 0.35, vol: 0.15, when: i * 0.09, echo: true }));
  }

  fanfare(): void {
    const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    notes.forEach((f, i) => this.tone({ from: f, dur: 0.4, vol: 0.16, when: i * 0.11, echo: true }));
    const ctx = this.ensure();
    if (!ctx) return;
    // confetti fizz
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 4000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.06, t0 + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.4);
    src.connect(hp).connect(g).connect(this.master);
    src.start(t0);
    src.stop(t0 + 1.5);
  }

  /** soft generative pad + occasional bird chirps */
  private startAmbient(): void {
    if (this.ambientOn || !this.ctx) return;
    this.ambientOn = true;
    const ctx = this.ctx;

    const pad = ctx.createGain();
    pad.gain.value = 0.045;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 600;
    pad.connect(lp).connect(this.master);

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'sine';
    oscB.type = 'sine';
    oscA.connect(pad);
    oscB.connect(pad);
    oscA.start();
    oscB.start();

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 220;
    lfo.connect(lfoGain).connect(lp.frequency);
    lfo.start();

    const roots = [130.81, 146.83, 164.81, 196.0, 220.0];
    const drift = () => {
      const root = roots[Math.floor(Math.random() * roots.length)];
      const t = ctx.currentTime;
      oscA.frequency.setTargetAtTime(root, t, 2.5);
      oscB.frequency.setTargetAtTime(root * 1.505, t, 2.5);
      window.setTimeout(drift, 7000 + Math.random() * 6000);
    };
    drift();

    const chirp = () => {
      if (!this.muted) {
        const f = 2200 + Math.random() * 700;
        this.tone({ type: 'sine', from: f, to: f * 1.3, dur: 0.09, vol: 0.03 });
        this.tone({ type: 'sine', from: f * 1.2, to: f * 0.9, dur: 0.11, vol: 0.025, when: 0.13 });
      }
      window.setTimeout(chirp, 6000 + Math.random() * 9000);
    };
    window.setTimeout(chirp, 4000);
  }
}
